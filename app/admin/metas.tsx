import { Card, CardContent } from "@/components/ui/card";
import type { Resumo } from "@/services/platform";

export function Metas({ resumo }: { resumo: Resumo }) {
  // Salvador vem primeiro na resposta: é a meta atual.
  const [salvador, ...proximas] = resumo.pracas;
  const percentual = Math.min(100, (salvador.cadastrados / salvador.meta) * 100);

  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-2">
      <Card>
        <CardContent>
          <p className="text-sm text-muted">Meta atual: {salvador.nome}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {salvador.cadastrados} <span className="text-lg font-normal text-muted">de {salvador.meta} cadastrados</span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-accent" style={{ width: `${percentual}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <Numero rotulo="Interessados em Salvador" valor={salvador.interessados} />
            <Numero rotulo="Vagas de fundador usadas" valor={`${resumo.vagasFundadorUsadas} de ${resumo.vagasFundadorTotal}`} />
            <Numero rotulo="Interessados sem cidade" valor={resumo.interessadosSemCidade} />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <p className="mb-2 text-sm text-muted">Próximas praças (meta de 100 em cada)</p>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1 font-medium">Praça</th>
                <th className="py-1 text-right font-medium">Cadastrados</th>
                <th className="py-1 text-right font-medium">Interessados</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {proximas.map((p) => (
                <tr key={p.nome}>
                  <td className="py-1">{p.nome}</td>
                  <td className="py-1 text-right tabular-nums">{p.cadastrados}</td>
                  <td className="py-1 text-right tabular-nums">{p.interessados}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: number | string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{rotulo}</dt>
      <dd className="mt-1 text-lg font-semibold">{valor}</dd>
    </div>
  );
}
