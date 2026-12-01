export const LEGAL_REPORT_DISCLAIMER =
  'Este relatório é destinado à organização financeira e documental. Ele não substitui a declaração oficial nem a orientação de contador ou profissional tributário habilitado.';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  includeDisclaimer = true
) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const lines: string[] = [];
  if (includeDisclaimer) {
    lines.push(escapeCell(`BANDEIRA CONTROL — ${LEGAL_REPORT_DISCLAIMER}`));
    lines.push('');
  }
  lines.push(headers.map(escapeCell).join(';'));
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(';'));
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToExcelHTML(
  filename: string,
  title: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const esc = (s: string | number) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8" /></head>
<body>
  <table>
    <tr><td colspan="${headers.length}" style="font-weight:bold;font-size:14pt;color:#1D4ED8;">BANDEIRA CONTROL — ${esc(title)}</td></tr>
    <tr><td colspan="${headers.length}" style="font-size:9pt;color:#475569;">${esc(LEGAL_REPORT_DISCLAIMER)}</td></tr>
    <tr></tr>
    <tr>${headers.map((h) => `<th style="background:#1D4ED8;color:#ffffff;font-weight:bold;">${esc(h)}</th>`).join('')}</tr>
    ${rows
      .map(
        (r) =>
          `<tr>${r
            .map((cell) => `<td>${esc(cell)}</td>`)
            .join('')}</tr>`
      )
      .join('')}
  </table>
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  triggerDownload(blob, filename.endsWith('.xls') ? filename : `${filename}.xls`);
}

export function exportBackupJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}
