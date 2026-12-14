import {Module} from '@nestjs/common';
import {RepsService} from './reps.service';
import {RepsController} from './reps.controller';

@Module({controllers: [RepsController], providers: [RepsService]})
export class RepsModule {}
