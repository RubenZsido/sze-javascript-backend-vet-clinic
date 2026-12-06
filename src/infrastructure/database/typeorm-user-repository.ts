import type { DataSource, Repository } from "typeorm";

import type {
  IUserRepository,
  UserCreateData,
  UserRecord,
  UserUpdateData,
} from "../../application/user-repository.js";
import { UserEntity } from "./entities/user.entity.js";
import { UserRole } from "./enums.js";

export class TypeOrmUserRepository implements IUserRepository {
  private readonly repo: Repository<UserEntity>;

  public constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(UserEntity);
  }

  public async findById(id: number): Promise<UserRecord | null> {
    const row = await this.repo.findOne({ where: { id } });
    return row ? toRecord(row) : null;
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.repo.findOne({ where: { email } });
    return row ? toRecord(row) : null;
  }

  public async create(data: UserCreateData): Promise<UserRecord> {
    const saved = await this.repo.save(
      this.repo.create({
        email: data.email,
        passwordHash: data.passwordHash,
        name: data.name,
        phone: data.phone,
        role: data.role as UserRole,
      }),
    );
    return toRecord(saved);
  }

  public async update(id: number, data: UserUpdateData): Promise<UserRecord | null> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      return null;
    }

    if (data.name !== undefined) existing.name = data.name;
    if (data.phone !== undefined) existing.phone = data.phone;

    return toRecord(await this.repo.save(existing));
  }
}

function toRecord(entity: UserEntity): UserRecord {
  return {
    id: entity.id,
    email: entity.email,
    passwordHash: entity.passwordHash,
    name: entity.name,
    phone: entity.phone,
    role: entity.role,
    createdAt: entity.createdAt,
  };
}
