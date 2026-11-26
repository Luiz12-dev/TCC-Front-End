import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BlockedPeriodService } from '../../core/services/blocked-period.service';
import { BlockedPeriod } from '../../core/models/blocked-period.model';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-blocked-periods',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './blocked-periods.html',
  styleUrl: './blocked-periods.css',
})
export class BlockedPeriods implements OnInit {
  private blockedPeriodService = inject(BlockedPeriodService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  blockedPeriods: BlockedPeriod[] = [];
  loading = true;
  isModalOpen = false;
  salvando = false;

  bpForm: FormGroup = this.fb.group({
    reason: ['', Validators.required],
    startDateTime: ['', Validators.required],
    endDateTime: ['', Validators.required]
  });

  ngOnInit() {
    this.loadPeriods();
  }

  loadPeriods() {
    this.loading = true;
    this.blockedPeriodService.findAll().subscribe({
      next: (data) => {
        this.blockedPeriods = data || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading blocked periods', err);
        this.loading = false;
        this.toast.error(this.mensagemDoErro(err, 'Não foi possível carregar os bloqueios.'));
      }
    });
  }

  openModal() {
    this.bpForm.reset();
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
  }

  savePeriod() {
    if (this.bpForm.invalid) return;

    const newBp = { ...this.bpForm.value };
    if (newBp.startDateTime && newBp.startDateTime.length === 16) newBp.startDateTime += ':00';
    if (newBp.endDateTime && newBp.endDateTime.length === 16) newBp.endDateTime += ':00';

    this.salvando = true;

    this.blockedPeriodService.create(newBp).subscribe({
      next: (created) => {
        this.salvando = false;
        this.blockedPeriods.push(created);
        this.closeModal();
        this.toast.success('Bloqueio criado.');
      },
      // A versao anterior adicionava o bloqueio na lista local e fechava o
      // modal mesmo quando a API recusava. A tela ficava identica a de um
      // sucesso, e o bloqueio sumia no proximo carregamento -- foi assim que
      // um 400 ("a data precisa estar no futuro") passou por despercebido.
      //
      // Agora o modal fica ABERTO de proposito: o motivo mais comum de recusa
      // e a data, e assim o usuario corrige sem redigitar tudo.
      error: (err) => {
        console.error('Error creating blocked period', err);
        this.salvando = false;
        this.toast.error(this.mensagemDoErro(err, 'Não foi possível criar o bloqueio.'));
      }
    });
  }

  deletePeriod(id: string) {
    if (!confirm('Tem certeza que deseja remover este bloqueio?')) return;

    this.blockedPeriodService.delete(id).subscribe({
      next: () => {
        this.blockedPeriods = this.blockedPeriods.filter(bp => bp.id !== id);
        this.toast.success('Bloqueio removido.');
      },
      // Tambem nao remove da lista quando a API recusa: o bloqueio continua
      // existindo no servidor, e apagar da tela daria a entender o contrario.
      error: (err) => {
        console.error('Error deleting blocked period', err);
        this.toast.error(this.mensagemDoErro(err, 'Não foi possível remover o bloqueio.'));
      }
    });
  }

  /**
   * Traduz a recusa da API para algo que o usuario entenda.
   *
   * O Core responde com StandardErrorDto, e o campo `message` traz o motivo
   * real -- mas em ingles e no vocabulario do codigo
   * ("startDateTime: Start must be in the future"). As duas regras que o
   * usuario tropeça de fato ganham texto proprio; o resto cai na mensagem do
   * servidor, que e melhor que um aviso generico.
   */
  private mensagemDoErro(err: unknown, padrao: string): string {
    if (!(err instanceof HttpErrorResponse)) return padrao;

    // status 0 = nao houve resposta: servidor fora do ar, ou rede caiu.
    if (err.status === 0) {
      return 'Sem resposta do servidor. Verifique se o sistema está no ar.';
    }
    if (err.status === 401) {
      return 'Sua sessão expirou. Faça login novamente.';
    }
    if (err.status === 403) {
      return 'Apenas o proprietário pode gerenciar bloqueios.';
    }

    const doServidor: string = err.error?.message ?? '';

    if (doServidor.includes('must be in the future')) {
      return 'A data e a hora do bloqueio precisam estar no futuro.';
    }
    if (doServidor.includes('Start date must be before end date')) {
      return 'O início do bloqueio precisa ser antes do fim.';
    }

    return doServidor || padrao;
  }
}
