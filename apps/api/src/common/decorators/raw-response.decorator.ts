import { SetMetadata } from '@nestjs/common';

export const SKIP_ENVELOPE = 'skipEnvelope';

/** Marks a route whose response must NOT be wrapped in the success envelope (e.g. SSE streams). */
export const RawResponse = (): MethodDecorator => SetMetadata(SKIP_ENVELOPE, true);
