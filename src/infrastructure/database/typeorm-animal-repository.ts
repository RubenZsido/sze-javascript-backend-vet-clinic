import type { DataSource, Repository } from "typeorm";

import type {
  AnimalCreateData,
  AnimalRecord,
  IAnimalRepository,
  AnimalUpdateData,
} from "../../application/animal-repository.js";
import { AnimalEntity } from "./entities/animal.entity.js";
import { AnimalStatus, Species } from "./enums.js";

export class TypeOrmAnimalRepository implements IAnimalRepository {
  private readonly repo: Repository<AnimalEntity>;

  public constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(AnimalEntity);
  }

  public async findAll(): Promise<AnimalRecord[]> {
    const rows = await this.repo.find({ order: { id: "ASC" } });
    return rows.map(toRecord);
  }

  public async findByOwnerId(ownerId: number): Promise<AnimalRecord[]> {
    const rows = await this.repo.find({
      where: { ownerId },
      order: { id: "ASC" },
    });
    return rows.map(toRecord);
  }

  public async findById(id: number): Promise<AnimalRecord | null> {
    const row = await this.repo.findOne({ where: { id } });
    return row ? toRecord(row) : null;
  }

  public async create(data: AnimalCreateData): Promise<AnimalRecord> {
    const saved = await this.repo.save(
      this.repo.create({
        ownerId: data.ownerId,
        name: data.name,
        species: data.species as Species,
        breed: data.breed,
        birthDate: data.birthDate,
        notes: data.notes,
        status: data.status as AnimalStatus,
      }),
    );
    return toRecord(saved);
  }

  public async update(id: number, data: AnimalUpdateData): Promise<AnimalRecord | null> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      return null;
    }

    if (data.name !== undefined) existing.name = data.name;
    if (data.species !== undefined) existing.species = data.species as Species;
    if (data.breed !== undefined) existing.breed = data.breed;
    if (data.birthDate !== undefined) existing.birthDate = data.birthDate;
    if (data.notes !== undefined) existing.notes = data.notes;
    if (data.status !== undefined) existing.status = data.status as AnimalStatus;

    return toRecord(await this.repo.save(existing));
  }
}

function toRecord(entity: AnimalEntity): AnimalRecord {
  return {
    id: entity.id,
    ownerId: entity.ownerId,
    name: entity.name,
    species: entity.species,
    breed: entity.breed,
    birthDate: entity.birthDate,
    notes: entity.notes,
    status: entity.status,
    createdAt: entity.createdAt,
  };
}
