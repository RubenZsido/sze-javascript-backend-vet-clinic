import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";

import { AppointmentEntity } from "./appointment.entity.js";

@Entity({ name: "treatments" })
export class TreatmentEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "appointment_id", type: "int" })
  appointmentId!: number;

  @ManyToOne(() => AppointmentEntity, (appointment) => appointment.treatments, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "appointment_id" })
  appointment!: AppointmentEntity;

  @Column({ type: "varchar", length: 500 })
  description!: string;

  @Column({ type: "varchar", length: 200, nullable: true })
  medication!: string | null;

  @Column({ name: "cost_huf", type: "int" })
  costHuf!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
