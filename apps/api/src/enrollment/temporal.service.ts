import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, Client } from '@temporalio/client';

@Injectable()
export class TemporalService {
  private clientPromise: Promise<Client> | null = null;

  constructor(private readonly config: ConfigService) {}

  async getClient(): Promise<Client> {
    if (this.clientPromise) return this.clientPromise;
    this.clientPromise = this.connect();
    return this.clientPromise;
  }

  private async connect(): Promise<Client> {
    const address = this.config.get<string>('TEMPORAL_ADDRESS', 'localhost:7233');
    const namespace = this.config.get<string>('TEMPORAL_NAMESPACE', 'default');
    try {
      const connection = await Connection.connect({ address });
      return new Client({ connection, namespace });
    } catch (err) {
      this.clientPromise = null;
      throw new ServiceUnavailableException(
        `Temporal server unavailable. Is it running at ${address}? Set TEMPORAL_ADDRESS if using a different host.`,
      );
    }
  }
}
