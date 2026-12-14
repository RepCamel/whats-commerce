import type {Rep} from '@wc/shared';
import {Staff} from '../auth/roles';
import {RepsService} from './reps.service';
import {Controller, Get} from '@nestjs/common';

@Controller('reps')
export class RepsController {
  constructor(private reps: RepsService) {}

  @Staff()
  @Get()
  list(): Promise<Rep[]> {
    return this.reps.list();
  }
}
