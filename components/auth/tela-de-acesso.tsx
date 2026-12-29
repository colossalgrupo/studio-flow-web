import Image from "next/image";

/** Moldura das telas de fora do painel: marca no topo e um cartão. */
export function TelaDeAcesso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src="/brand/mark.svg" alt="Studio Schedulle" width={58} height={48} className="mb-3" />
          <h1 className="text-lg font-semibold">{titulo}</h1>
        </div>
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">{children}</div>
      </div>
    </div>
  );
}
