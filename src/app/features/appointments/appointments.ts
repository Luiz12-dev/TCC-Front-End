import { Component, DestroyRef, NgZone, PLATFORM_ID, inject, OnInit } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AppointmentService } from '../../core/services/appointment.service';
import { Appointment, AppointmentStatus } from '../../core/models/appointment.model';
import { atualizarPeriodicamente } from '../../core/utils/atualizacao-automatica';

@Component({
  selector: 'app-appointments',
  imports: [CommonModule],
  templateUrl: './appointments.html',
  styleUrl: './appointments.css',
})
export class Appointments implements OnInit {
  private appointmentService = inject(AppointmentService);
  private destroyRef = inject(DestroyRef);
  private zone = inject(NgZone);
  private ehNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  appointments: Appointment[] = [];
  filteredAppointments: Appointment[] = [];
  loading = true;
  currentFilter: AppointmentStatus | 'ALL' = 'ALL';

  ngOnInit() {
    this.loadAppointments();

    // Um cliente pode cancelar pelo lado dele a qualquer momento; sem
    // reperguntar, o dono operava sobre uma agenda desatualizada.
    if (this.ehNavegador) {
      atualizarPeriodicamente(this.zone, this.destroyRef, () => this.loadAppointments(true));
    }
  }

  /**
   * @param silencioso atualizacao de fundo: nao acende o "carregando" e
   * preserva o filtro escolhido. Recarregar com applyFilter('ALL') jogaria o
   * dono de volta para "Todos" a cada 20 segundos, no meio do trabalho dele.
   */
  loadAppointments(silencioso = false) {
    if (!silencioso) {
      this.loading = true;
    }

    this.appointmentService.getAll().subscribe({
      next: (data) => {
        this.appointments = data || [];
        this.applyFilter(silencioso ? this.currentFilter : 'ALL');
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading appointments', err);
        this.loading = false;
      }
    });
  }

  applyFilter(filter: AppointmentStatus | 'ALL') {
    this.currentFilter = filter;
    if (filter === 'ALL') {
      this.filteredAppointments = this.appointments;
    } else {
      this.filteredAppointments = this.appointments.filter(app => app.status === filter);
    }
  }

  updateStatus(id: string, newStatus: string) {
    this.appointmentService.updateStatus(id, newStatus).subscribe({
      next: (updated) => {
        const index = this.appointments.findIndex(a => a.id === id);
        if(index !== -1) this.appointments[index] = updated;
        this.applyFilter(this.currentFilter);
      },
      error: (err) => console.error('Error updating status', err)
    });
  }

  cancelAppointment(id: string) {
    if(confirm('Deseja realmente cancelar este agendamento?')) {
      this.appointmentService.cancel(id).subscribe({
        next: (updated) => {
          const index = this.appointments.findIndex(a => a.id === id);
          if(index !== -1) this.appointments[index] = updated;
          this.applyFilter(this.currentFilter);
        },
        error: (err) => console.error('Error cancelling appointment', err)
      });
    }
  }

  getStatusBadgeClass(status: string): string {
    switch(status) {
      case 'PENDING': return 'status-badge pending';
      case 'CONFIRMED': return 'status-badge confirmed';
      case 'IN_PROGRESS': return 'status-badge progress';
      case 'COMPLETED': return 'status-badge done';
      case 'CANCELLED': return 'status-badge cancelled';
      default: return 'status-badge pending';
    }
  }

  translateStatus(status: string): string {
    switch(status) {
      case 'PENDING': return 'Pendente';
      case 'CONFIRMED': return 'Confirmado';
      case 'IN_PROGRESS': return 'Em andamento';
      case 'COMPLETED': return 'Concluído';
      case 'CANCELLED': return 'Cancelado';
      default: return status;
    }
  }

  getClientInitials(app: Appointment): string {
    const name = app.clientName || 'CL';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
}
