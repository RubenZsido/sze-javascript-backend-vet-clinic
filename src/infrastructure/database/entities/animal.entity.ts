import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";

import { AnimalStatus, Species } from "../enums.js";
import { AppointmentEntity } from "./appointment.entity.js";
import { UserEntity } from "./user.entity.js";

@Entity({ name: "animals" })
export class AnimalEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "owner_id", type: "int" })
  ownerId!: number;

  @ManyToOne(() => UserEntity, (owner) => owner.animals, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "owner_id" })
  owner!: UserEntity;

  @Column({ type: "varchar", length: 120 })
  name!: string;

  @Column({ type: "enum", enum: Species, enumName: "species" })
  species!: Species;

  @Column({ type: "varchar", length: 120, nullable: true })
  breed!: string | null;

  @Column({ name: "birth_date", type: "date", nullable: true })
  birthDate!: string | null;

  @Column({ type: "varchar", length: 2000, nullable: true })
  notes!: string | null;

  @Column({
    type: "enum",
    enum: AnimalStatus,
    enumName: "animal_status",
    default: AnimalStatus.Active,
  })
  status!: AnimalStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @OneToMany(() => AppointmentEntity, (appointment) => appointment.animal)
  appointments!: AppointmentEntity[];
}
