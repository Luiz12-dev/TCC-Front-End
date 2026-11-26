import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { BlockedPeriods } from './blocked-periods';
import { BlockedPeriodService } from '../../core/services/blocked-period.service';
import { ToastService } from '../../core/services/toast.service';
import { BlockedPeriod } from '../../core/models/blocked-period.model';

/** Resposta de recusa do Core: StandardErrorDto no corpo. */
function recusa(status: number, message?: string) {
  return new HttpErrorResponse({
    status,
    statusText: 'erro',
    error: message ? { status, error: 'Validation Error', message } : null,
  });
}

const EXISTENTE: BlockedPeriod = {
  id: 'bp-1',
  startDateTime: '2099-01-01T12:00:00',
  endDateTime: '2099-01-01T13:00:00',
  reason: 'Almoco',
};

describe('BlockedPeriods', () => {
  let component: BlockedPeriods;
  let fixture: ComponentFixture<BlockedPeriods>;
  let avisos: string[];

  /** @param api sobrescreve os metodos do BlockedPeriodService neste teste. */
  async function montar(api: Partial<Record<'findAll' | 'create' | 'delete', unknown>> = {}) {
    avisos = [];
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [BlockedPeriods],
      providers: [
        {
          provide: BlockedPeriodService,
          useValue: {
            findAll: () => of([EXISTENTE]),
            create: () => of(EXISTENTE),
            delete: () => of(undefined),
            ...api,
          },
        },
        {
          provide: ToastService,
          useValue: {
            success: (m: string) => avisos.push(m),
            error: (m: string) => avisos.push(m),
            info: (m: string) => avisos.push(m),
            warning: (m: string) => avisos.push(m),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BlockedPeriods);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function preencher() {
    component.openModal();
    component.bpForm.setValue({
      reason: 'Dentista',
      startDateTime: '2099-01-02T15:00',
      endDateTime: '2099-01-02T16:00',
    });
  }

  it('should create', async () => {
    await montar();
    expect(component).toBeTruthy();
  });

  it('lista os bloqueios que a API devolve', async () => {
    await montar();
    expect(component.blockedPeriods.map(bp => bp.reason)).toEqual(['Almoco']);
  });

  describe('quando a API recusa a criacao', () => {
    // Antes, a tela adicionava o bloqueio na lista local e fechava o modal
    // mesmo com a recusa: ficava igual a um sucesso e o bloqueio sumia no
    // proximo carregamento. Foi assim que um 400 por data no passado passou
    // despercebido.

    it('nao adiciona o bloqueio na lista', async () => {
      await montar({ create: () => throwError(() => recusa(400, 'startDateTime: Start must be in the future')) });
      preencher();

      component.savePeriod();

      expect(component.blockedPeriods.map(bp => bp.reason)).toEqual(['Almoco']);
    });

    it('mantem o modal aberto para o usuario corrigir a data', async () => {
      await montar({ create: () => throwError(() => recusa(400, 'startDateTime: Start must be in the future')) });
      preencher();

      component.savePeriod();

      expect(component.isModalOpen).toBe(true);
      expect(component.salvando).toBe(false);
    });

    it('avisa, em portugues, que a data precisa estar no futuro', async () => {
      await montar({ create: () => throwError(() => recusa(400, 'startDateTime: Start must be in the future, endDateTime: End must be in the future')) });
      preencher();

      component.savePeriod();

      expect(avisos).toContain('A data e a hora do bloqueio precisam estar no futuro.');
    });

    it('avisa quando o inicio nao vem antes do fim', async () => {
      await montar({ create: () => throwError(() => recusa(400, 'Start date must be before end date')) });
      preencher();

      component.savePeriod();

      expect(avisos).toContain('O início do bloqueio precisa ser antes do fim.');
    });

    it('avisa sobre permissao quando a API responde 403', async () => {
      await montar({ create: () => throwError(() => recusa(403)) });
      preencher();

      component.savePeriod();

      expect(avisos).toContain('Apenas o proprietário pode gerenciar bloqueios.');
    });

    it('avisa quando nao houve resposta do servidor', async () => {
      await montar({ create: () => throwError(() => recusa(0)) });
      preencher();

      component.savePeriod();

      expect(avisos.some(a => a.includes('Sem resposta do servidor'))).toBe(true);
    });
  });

  it('adiciona na lista e avisa quando a criacao da certo', async () => {
    const criado: BlockedPeriod = { ...EXISTENTE, id: 'bp-2', reason: 'Dentista' };
    await montar({ create: () => of(criado) });
    preencher();

    component.savePeriod();

    expect(component.blockedPeriods.map(bp => bp.reason)).toEqual(['Almoco', 'Dentista']);
    expect(component.isModalOpen).toBe(false);
    expect(avisos).toContain('Bloqueio criado.');
  });

  describe('exclusao', () => {
    it('nao remove da tela quando a API recusa', async () => {
      // O bloqueio continua existindo no servidor; apagar da tela daria a
      // entender o contrario.
      await montar({ delete: () => throwError(() => recusa(403)) });
      vi.spyOn(window, 'confirm').mockReturnValue(true);

      component.deletePeriod('bp-1');

      expect(component.blockedPeriods.map(bp => bp.id)).toEqual(['bp-1']);
      expect(avisos).toContain('Apenas o proprietário pode gerenciar bloqueios.');
    });

    it('remove da tela quando a API confirma', async () => {
      await montar();
      vi.spyOn(window, 'confirm').mockReturnValue(true);

      component.deletePeriod('bp-1');

      expect(component.blockedPeriods).toHaveLength(0);
      expect(avisos).toContain('Bloqueio removido.');
    });
  });
});
