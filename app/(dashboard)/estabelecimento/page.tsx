"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { SemanaEditor } from "@/components/semana-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { erroDaSemana, type Intervalo } from "@/lib/horarios";
import { ContaRecebimento } from "./conta-recebimento";
import { obterGestao, salvarGestao, type PoliticaCancelamento } from "@/services/hours";

const FAIXAS: { campo: keyof PoliticaCancelamento; rotulo: string }[] = [
  { campo: "reembolso48h", rotulo: "Com 48h ou mais de antecedência" },
  { campo: "reembolso24h", rotulo: "Entre 24h e 48h antes" },
  { campo: "reembolsoMenos24h", rotulo: "Com menos de 24h" },
];

/** Ponto de partida sugerido; só vale depois de salvo. */
const SUGESTAO: PoliticaCancelamento = { reembolso48h: 100, reembolso24h: 50, reembolsoMenos24h: 0 };

export default function EstabelecimentoPage() {
  const [funcionamento, setFuncionamento] = useState<Intervalo[]>([]);
  const [politica, setPolitica] = useState<PoliticaCancelamento>(SUGESTAO);
  const [semConta, setSemConta] = useState(false);
  const [motivoSemConta, setMotivoSemConta] = useState<string | null>(null);
  const [politicaSalva, setPoliticaSalva] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null);

  useEffect(() => {
    obterGestao()
      .then((g) => {
        setFuncionamento(g.funcionamento);
        setSemConta(g.contaRecebimento === false);
        setMotivoSemConta(g.contaRecebimentoMotivo ?? null);
        if (g.politicaCancelamento) {
          setPolitica(g.politicaCancelamento);
          setPoliticaSalva(true);
        }
      })
      // Sem os dados atuais não se mostra o formulário, para não salvar uma semana vazia por cima.
      .catch(() => setFalhou(true))
      .finally(() => setCarregando(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const erro = erroDaSemana(funcionamento);
    if (erro) {
      setMensagem({ texto: erro, erro: true });
      return;
    }
    setMensagem(null);
    setSalvando(true);
    try {
      await salvarGestao({ funcionamento, politicaCancelamento: politica });
      setPoliticaSalva(true);
      setMensagem({ texto: "Alterações salvas.", erro: false });
    } catch (err) {
      setMensagem({ texto: err instanceof Error ? err.message : "Não foi possível salvar.", erro: true });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      <PageHeader title="Estabelecimento" description="Horário de funcionamento e regras de cancelamento" />
      {semConta && <ContaRecebimento motivo={motivoSemConta} onCriada={() => setSemConta(false)} />}
      {carregando ? (
        <div className="flex h-40 items-center justify-center text-muted">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : falhou ? (
        <p className="py-16 text-center text-danger">
          Não foi possível carregar os dados do estabelecimento. Atualize a página para tentar de novo.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-6">
          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold">Horário de funcionamento</h3>
              <p className="mb-2 mt-1 text-sm text-muted">
                O app só oferece horários dentro deste período. Quem não tem horário próprio cadastrado atende nele.
              </p>
              <SemanaEditor semana={funcionamento} onChange={setFuncionamento} />
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h3 className="text-sm font-semibold">Cancelamento pelo cliente</h3>
              <p className="mb-3 mt-1 text-sm text-muted">
                Quanto do valor pago volta para o cliente quando ele cancela pelo app.
                {!politicaSalva &&
                  " Os valores abaixo são uma sugestão. Enquanto não salvar, o cliente não consegue cancelar sozinho um horário pago."}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {FAIXAS.map(({ campo, rotulo }) => (
                  <Field key={campo} label={rotulo}>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        required
                        value={politica[campo]}
                        onChange={(e) => setPolitica({ ...politica, [campo]: Number(e.target.value) })}
                      />
                      <span className="text-sm text-muted">%</span>
                    </div>
                  </Field>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3">
            {mensagem && (
              <p role="status" className={mensagem.erro ? "text-sm text-danger" : "text-sm text-accent"}>
                {mensagem.texto}
              </p>
            )}
            <Button type="submit" disabled={salvando}>
              {salvando && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
