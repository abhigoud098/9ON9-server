import 'dotenv/config';
import { Queue } from 'bullmq';
import { Module, OnApplicationShutdown, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { MAIL_QUEUE } from './mail.constants';
import { MailService } from './mail.service';
import { MailProcessor } from './mail.processor';
import { QueueModule } from '../queue';

const development = process.env.NODE_ENV === 'development';
@Module({
  imports: development ? [] : [QueueModule.registerAsync(MAIL_QUEUE)],
  providers: development
    ? [{ provide: MailService, useValue: { send: async () => undefined } }]
    : [MailService, MailProcessor],
  exports: [MailService],
})
export class MailModule implements OnApplicationShutdown {
  constructor(
    @Optional()
    @InjectQueue(MAIL_QUEUE)
    private readonly mailQueue?: Queue,
  ) {}

  async onApplicationShutdown() {
    await this.mailQueue?.disconnect();
  }
}
