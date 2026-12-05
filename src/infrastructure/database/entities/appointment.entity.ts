import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";

import { AppointmentStatus } from "../enums.js";
import { AnimalEntity } from "./animal.entity.js";
import { TreatmentEntity } from "./treatment.entity.js";

@Entity({ name: "appointments" })
export class AppointmentEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "animal_id", type: "int" })
  animalId!: number;

  @ManyToOne(() => AnimalEntity, (animal) => animal.appointments, {
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "animal_id" })
  animal!: AnimalEntity;

  @Column({ name: "starts_at", type: "timestamptz" })
  startsAt!: Date;

  @Column({ type: "varchar", length: 500 })
  reason!: string;

  @Column({
    type: "enum",
    enum: AppointmentStatus,
    enumName: "appointment_status",
    default: AppointmentStatus.Booked,
  })
  status!: AppointmentStatus;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @OneToMany(() => TreatmentEntity, (treatment) => treatment.appointment)
  treatments!: TreatmentEntity[];
}
