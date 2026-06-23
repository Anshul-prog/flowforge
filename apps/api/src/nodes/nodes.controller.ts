import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { listSerializableNodes } from '@flowforge/node-sdk';
import { ApiErrorCode } from '@flowforge/types';

@Controller('nodes')
export class NodesController {
  @Get()
  list() {
    return listSerializableNodes();
  }

  @Get(':type')
  get(@Param('type') type: string) {
    const node = listSerializableNodes().find((n) => n.type === type);
    if (!node) {
      throw new NotFoundException({ code: ApiErrorCode.NOT_FOUND, message: 'Node type not found.' });
    }
    return node;
  }
}
