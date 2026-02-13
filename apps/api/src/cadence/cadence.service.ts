import { Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import type { Cadence, CreateCadenceDto, UpdateCadenceDto } from '@repo/shared';

@Injectable()
export class CadenceService {
  private readonly store = new Map<string, Cadence>();

  create(payload: CreateCadenceDto): Cadence {
    const id = `cad_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
    const cadence: Cadence = { ...payload, id };
    this.store.set(id, cadence);
    return cadence;
  }

  findOne(id: string): Cadence {
    const cadence = this.store.get(id);
    if (!cadence) throw new NotFoundException(`Cadence ${id} not found`);
    return cadence;
  }

  update(id: string, payload: UpdateCadenceDto): Cadence {
    const existing = this.findOne(id);
    const updated: Cadence = { ...existing, name: payload.name, steps: payload.steps };
    this.store.set(id, updated);
    return updated;
  }
}
