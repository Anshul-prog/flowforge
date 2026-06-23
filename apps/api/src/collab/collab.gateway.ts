import type { OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import IORedis, { type Redis } from 'ioredis';
import {
  CollabEvents,
  EXECUTION_CHANNEL_PREFIX,
  type CursorMovePayload,
  type ExecutionUpdateEvent,
  type JoinWorkflowPayload,
  type LeaveWorkflowPayload,
  type NodeUpdatePayload,
} from '@flowforge/types';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

/**
 * Real-time collaboration + live execution gateway on the `/collab` namespace.
 * Clients join a workflow "room"; node/cursor updates are broadcast to peers.
 * A Redis psubscribe on `execution:*` bridges worker progress into the matching
 * workflow room as `execution-update` events.
 */
@WebSocketGateway({ namespace: '/collab', cors: { origin: env.FRONTEND_URL, credentials: true } })
export class CollabGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
  @WebSocketServer() server!: Server;
  private subscriber?: Redis;
  private readonly executionWorkflow = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    const url = process.env.REDIS_URL;
    if (!url) {
      return;
    }
    this.subscriber = new IORedis(url, { maxRetriesPerRequest: null, enableReadyCheck: false });
    void this.subscriber.psubscribe(`${EXECUTION_CHANNEL_PREFIX}*`);
    this.subscriber.on('pmessage', (_pattern, _channel, message) => void this.relayExecutionUpdate(message));
  }

  handleConnection(client: Socket): void {
    client.data.color = COLORS[hash(client.id) % COLORS.length];
  }

  handleDisconnect(client: Socket): void {
    for (const room of client.rooms) {
      if (room !== client.id) {
        client.to(room).emit(CollabEvents.UserLeft, { userId: client.id });
      }
    }
  }

  @SubscribeMessage(CollabEvents.JoinWorkflow)
  onJoin(@ConnectedSocket() client: Socket, @MessageBody() body: JoinWorkflowPayload): void {
    void client.join(body.workflowId);
    client.to(body.workflowId).emit(CollabEvents.UserJoined, {
      userId: client.id,
      name: 'Collaborator',
      color: client.data.color,
    });
  }

  @SubscribeMessage(CollabEvents.LeaveWorkflow)
  onLeave(@ConnectedSocket() client: Socket, @MessageBody() body: LeaveWorkflowPayload): void {
    void client.leave(body.workflowId);
    client.to(body.workflowId).emit(CollabEvents.UserLeft, { userId: client.id });
  }

  @SubscribeMessage(CollabEvents.NodeUpdate)
  onNodeUpdate(@ConnectedSocket() client: Socket, @MessageBody() body: NodeUpdatePayload): void {
    client.to(body.workflowId).emit(CollabEvents.NodePatched, {
      nodeId: body.nodeId,
      changes: body.changes,
      userId: client.id,
    });
  }

  @SubscribeMessage(CollabEvents.CursorMove)
  onCursorMove(@ConnectedSocket() client: Socket, @MessageBody() body: CursorMovePayload): void {
    client.to(body.workflowId).emit(CollabEvents.CursorMoved, { userId: client.id, position: body.position });
  }

  private async relayExecutionUpdate(message: string): Promise<void> {
    let event: ExecutionUpdateEvent;
    try {
      event = JSON.parse(message) as ExecutionUpdateEvent;
    } catch {
      return;
    }
    const workflowId = await this.resolveWorkflowId(event.executionId);
    if (workflowId) {
      this.server.to(workflowId).emit(CollabEvents.ExecutionUpdate, event);
    }
    this.server.to(`exec:${event.executionId}`).emit(CollabEvents.ExecutionUpdate, event);
  }

  private async resolveWorkflowId(executionId: string): Promise<string | undefined> {
    const cached = this.executionWorkflow.get(executionId);
    if (cached) {
      return cached;
    }
    const execution = await this.prisma.execution.findUnique({
      where: { id: executionId },
      select: { workflowId: true },
    });
    if (execution) {
      this.executionWorkflow.set(executionId, execution.workflowId);
      return execution.workflowId;
    }
    return undefined;
  }
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}
