import type { RequestHandler } from "express";

import type { AppointmentService } from "../application/appointment-service.js";
import type { GetAppointmentSlots } from "../application/get-appointment-slots.js";
import { authOf, idOf, paramOf, sendJson } from "./middleware.js";

export class AppointmentsController {
  public constructor(
    private readonly getSlots: GetAppointmentSlots,
    private readonly appointments: AppointmentService,
    // Tops up started visits so Bruno can record treatments on every run.
    private readonly ensureDemoVisits?: () => Promise<void>,
  ) {}

  public listSlots: RequestHandler = async (request, response, next) => {
    await sendJson(response, next, 200, async () => ({
      data: await this.getSlots.execute(request.query.date),
    }));
  };

  public list: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, async () => {
      // Only the admin list refreshes fixture visits. A user list stays a plain query.
      if (auth.role === "admin" && this.ensureDemoVisits) {
        await this.ensureDemoVisits();
      }
      return this.appointments.list(auth, request.query);
    });
  };

  public getById: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () => this.appointments.getById(auth, idOf(request)));
  };

  public create: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 201, () => this.appointments.create(auth, request.body));
  };

  public update: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.appointments.update(auth, idOf(request), request.body),
    );
  };

  public cancel: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () => this.appointments.cancel(auth, idOf(request)));
  };

  public complete: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () => this.appointments.complete(auth, idOf(request)));
  };

  public addTreatment: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 201, () =>
      this.appointments.addTreatment(auth, idOf(request), request.body),
    );
  };

  public updateTreatment: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.appointments.updateTreatment(
        auth,
        idOf(request),
        paramOf(request, "treatmentId"),
        request.body,
      ),
    );
  };

  public removeTreatment: RequestHandler = async (request, response, next) => {
    const auth = authOf(request);
    await sendJson(response, next, 200, () =>
      this.appointments.removeTreatment(auth, idOf(request), paramOf(request, "treatmentId")),
    );
  };
}
