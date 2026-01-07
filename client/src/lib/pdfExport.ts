import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PdfExportOptions {
  title: string;
  subtitle?: string;
  filename: string;
}

export interface TableColumn {
  header: string;
  key: string;
  width?: number;
}

export interface TableData {
  columns: TableColumn[];
  rows: Record<string, string | number>[];
}

export interface KpiData {
  label: string;
  value: string | number;
}

export function createPdf(options: PdfExportOptions): jsPDF {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-PT', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text('BookHotel', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(dateStr, pageWidth - 14, 15, { align: 'right' });

  doc.setDrawColor(200, 200, 200);
  doc.line(14, 20, pageWidth - 14, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30);
  doc.text(options.title, 14, 32);

  if (options.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(options.subtitle, 14, 40);
  }

  return doc;
}

export function addKpis(doc: jsPDF, kpis: KpiData[], startY: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const kpiWidth = (pageWidth - 28 - (kpis.length - 1) * 4) / Math.min(kpis.length, 4);
  const rows = Math.ceil(kpis.length / 4);
  
  let currentY = startY;
  
  for (let row = 0; row < rows; row++) {
    const rowKpis = kpis.slice(row * 4, (row + 1) * 4);
    
    rowKpis.forEach((kpi, index) => {
      const x = 14 + index * (kpiWidth + 4);
      
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(x, currentY, kpiWidth, 20, 2, 2, 'F');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text(String(kpi.value), x + kpiWidth / 2, currentY + 9, { align: 'center' });
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(kpi.label, x + kpiWidth / 2, currentY + 16, { align: 'center' });
    });
    
    currentY += 26;
  }
  
  return currentY;
}

export function addTable(doc: jsPDF, data: TableData, startY: number, title?: string): number {
  if (title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(title, 14, startY);
    startY += 6;
  }

  const headers = data.columns.map(col => col.header);
  const body = data.rows.map(row => 
    data.columns.map(col => String(row[col.key] ?? ''))
  );

  autoTable(doc, {
    head: [headers],
    body: body,
    startY: startY,
    margin: { left: 14, right: 14 },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      textColor: [30, 30, 30],
      lineColor: [220, 220, 220],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [60, 60, 60],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248],
    },
    columnStyles: data.columns.reduce((acc, col, index) => {
      if (col.width) {
        acc[index] = { cellWidth: col.width };
      }
      return acc;
    }, {} as Record<number, { cellWidth: number }>),
  });

  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
}

export function addSection(doc: jsPDF, title: string, startY: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 30);
  doc.text(title, 14, startY);
  return startY + 8;
}

export function addText(doc: jsPDF, text: string, startY: number): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const lines = doc.splitTextToSize(text, pageWidth - 28);
  doc.text(lines, 14, startY);
  
  return startY + lines.length * 5 + 4;
}

export function addPageNumbers(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `Página ${i} de ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }
}

export function savePdf(doc: jsPDF, filename: string): void {
  addPageNumbers(doc);
  doc.save(`${filename}.pdf`);
}

export function checkNewPage(doc: jsPDF, currentY: number, minSpace: number = 40): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + minSpace > pageHeight - 20) {
    doc.addPage();
    return 20;
  }
  return currentY;
}
