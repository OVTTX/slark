import * as XLSX from 'xlsx'

function nomeSeguro(nome) {
  return String(nome || 'relatorio')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// abas: [{ nome: 'Boletim', linhas: [{ Coluna: valor }] }]
export function exportarPlanilha(nomeArquivo, abas) {
  const wb = XLSX.utils.book_new()
  for (const aba of abas) {
    const linhas = aba.linhas?.length ? aba.linhas : [{ Aviso: 'Sem dados para exportar' }]
    const ws = XLSX.utils.json_to_sheet(linhas)
    XLSX.utils.book_append_sheet(wb, ws, String(aba.nome || 'Dados').slice(0, 31))
  }
  XLSX.writeFile(wb, `${nomeSeguro(nomeArquivo)}.xlsx`)
}

export function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

// Abre uma janela limpa, pronta para imprimir ou salvar em PDF pelo navegador.
export function abrirImpressao(titulo, corpoHtml) {
  const janela = window.open('', '_blank', 'noopener=no,width=900,height=1100')
  if (!janela) return false
  janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escaparHtml(titulo)}</title>
<style>
  *{box-sizing:border-box}body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0b0f2a;margin:32px;line-height:1.45}
  h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #dde;padding-bottom:4px}
  .muted{color:#667;font-size:12px}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}
  th,td{border:1px solid #dde;padding:6px 8px;text-align:left}th{background:#f2f4fb}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
  .kpi{border:1px solid #dde;border-radius:8px;padding:8px}.kpi b{display:block;font-size:18px}
  .tag{display:inline-block;padding:2px 8px;border-radius:99px;background:#eef;font-size:11px;margin:2px 4px 2px 0}
  .actions{margin-top:24px}@media print{.actions{display:none}body{margin:12mm}}
</style></head><body>${corpoHtml}
<div class="actions"><button onclick="window.print()">Imprimir / salvar em PDF</button></div></body></html>`)
  janela.document.close()
  janela.focus()
  return true
}

export function linkWhatsApp(texto, telefone = '') {
  const numero = String(telefone || '').replace(/\D/g, '')
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
