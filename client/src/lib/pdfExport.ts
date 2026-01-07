/**
 * ============================================================================
 * UTILITÁRIO DE EXPORTAÇÃO PDF - BookHotel
 * ============================================================================
 * Este módulo fornece funções para gerar documentos PDF com branding do hotel.
 * Utiliza as bibliotecas jsPDF e jspdf-autotable.
 * 
 * Funções disponíveis:
 * - createPdf: Cria um novo documento PDF com cabeçalho
 * - addKpis: Adiciona cartões de métricas/KPIs
 * - addTable: Adiciona uma tabela de dados
 * - addSection: Adiciona um título de secção
 * - addText: Adiciona um parágrafo de texto
 * - addPageNumbers: Adiciona numeração de páginas
 * - savePdf: Guarda e transfere o PDF
 * - checkNewPage: Verifica se precisa de nova página
 * 
 * Uso típico:
 * const doc = createPdf({ title: 'Relatório', filename: 'relatorio' });
 * addTable(doc, tableData, 50);
 * savePdf(doc, 'relatorio-bookhotel');
 * ============================================================================
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ============================================================================
// INTERFACES/TIPOS
// ============================================================================

/**
 * Opções para criar um novo documento PDF.
 */
export interface PdfExportOptions {
  title: string;        // Título principal do documento
  subtitle?: string;    // Subtítulo opcional (ex: 'Total: 50 reservas')
  filename: string;     // Nome base do ficheiro (sem extensão)
}

/**
 * Definição de uma coluna da tabela.
 */
export interface TableColumn {
  header: string;   // Texto do cabeçalho
  key: string;      // Chave para mapear os dados
  width?: number;   // Largura opcional em mm
}

/**
 * Dados de uma tabela (colunas + linhas).
 */
export interface TableData {
  columns: TableColumn[];                         // Definição das colunas
  rows: Record<string, string | number>[];        // Array de objectos com os dados
}

/**
 * Dados de um KPI/métrica para exibição em cartão.
 */
export interface KpiData {
  label: string;          // Etiqueta descritiva (ex: 'Total de Reservas')
  value: string | number; // Valor a exibir (ex: '150' ou '85%')
}

// ============================================================================
// FUNÇÕES PRINCIPAIS
// ============================================================================

/**
 * Cria um novo documento PDF com cabeçalho padrão do BookHotel.
 * 
 * O cabeçalho inclui:
 * - Logo/nome "BookHotel" no canto superior esquerdo
 * - Data e hora atual no canto superior direito
 * - Linha separadora
 * - Título principal e subtítulo (se fornecido)
 * 
 * @param options - Opções de configuração do PDF
 * @returns Instância do jsPDF para adicionar mais conteúdo
 */
export function createPdf(options: PdfExportOptions): jsPDF {
  // Criar documento A4 em orientação retrato
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Formatar data/hora atual em português
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-PT', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // === CABEÇALHO ===
  
  // Nome do hotel (canto superior esquerdo)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100); // Cinzento
  doc.text('BookHotel', 14, 15);

  // Data/hora (canto superior direito)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(dateStr, pageWidth - 14, 15, { align: 'right' });

  // Linha separadora
  doc.setDrawColor(200, 200, 200);
  doc.line(14, 20, pageWidth - 14, 20);

  // === TÍTULO ===
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30, 30, 30); // Quase preto
  doc.text(options.title, 14, 32);

  // Subtítulo (opcional)
  if (options.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(options.subtitle, 14, 40);
  }

  return doc;
}

/**
 * Adiciona cartões de KPIs/métricas ao documento.
 * 
 * Os KPIs são exibidos em cartões cinzentos com:
 * - Valor em destaque (fonte grande, negrito)
 * - Etiqueta descritiva abaixo
 * 
 * Até 4 KPIs são exibidos por linha.
 * 
 * @param doc - Instância do jsPDF
 * @param kpis - Array de KPIs a exibir
 * @param startY - Posição Y inicial
 * @returns Posição Y após os KPIs
 */
export function addKpis(doc: jsPDF, kpis: KpiData[], startY: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Calcular largura de cada cartão KPI (máximo 4 por linha)
  const kpiWidth = (pageWidth - 28 - (kpis.length - 1) * 4) / Math.min(kpis.length, 4);
  const rows = Math.ceil(kpis.length / 4); // Número de linhas necessárias
  
  let currentY = startY;
  
  // Desenhar cada linha de KPIs
  for (let row = 0; row < rows; row++) {
    const rowKpis = kpis.slice(row * 4, (row + 1) * 4);
    
    rowKpis.forEach((kpi, index) => {
      const x = 14 + index * (kpiWidth + 4);
      
      // Fundo cinzento claro com cantos arredondados
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(x, currentY, kpiWidth, 20, 2, 2, 'F');
      
      // Valor em destaque
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(30, 30, 30);
      doc.text(String(kpi.value), x + kpiWidth / 2, currentY + 9, { align: 'center' });
      
      // Etiqueta descritiva
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(kpi.label, x + kpiWidth / 2, currentY + 16, { align: 'center' });
    });
    
    currentY += 26; // Espaçamento entre linhas de KPIs
  }
  
  return currentY;
}

/**
 * Adiciona uma tabela de dados ao documento.
 * 
 * Utiliza a biblioteca jspdf-autotable para criar tabelas estilizadas com:
 * - Cabeçalho escuro com texto branco
 * - Linhas alternadas em cinzento claro
 * - Bordas subtis
 * 
 * @param doc - Instância do jsPDF
 * @param data - Dados da tabela (colunas e linhas)
 * @param startY - Posição Y inicial
 * @param title - Título opcional da tabela
 * @returns Posição Y após a tabela
 */
export function addTable(doc: jsPDF, data: TableData, startY: number, title?: string): number {
  // Título opcional da tabela
  if (title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(title, 14, startY);
    startY += 6;
  }

  // Preparar dados para a biblioteca autoTable
  const headers = data.columns.map(col => col.header);
  const body = data.rows.map(row => 
    data.columns.map(col => String(row[col.key] ?? ''))
  );

  // Gerar tabela com estilos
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
      fillColor: [60, 60, 60],      // Cabeçalho cinzento escuro
      textColor: [255, 255, 255],   // Texto branco
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 248, 248],   // Linhas alternadas em cinzento muito claro
    },
    // Aplicar larguras personalizadas se definidas
    columnStyles: data.columns.reduce((acc, col, index) => {
      if (col.width) {
        acc[index] = { cellWidth: col.width };
      }
      return acc;
    }, {} as Record<number, { cellWidth: number }>),
  });

  // Retornar posição Y após a tabela (com espaçamento)
  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
}

/**
 * Adiciona um título de secção ao documento.
 * 
 * @param doc - Instância do jsPDF
 * @param title - Texto do título
 * @param startY - Posição Y inicial
 * @returns Posição Y após o título
 */
export function addSection(doc: jsPDF, title: string, startY: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 30, 30);
  doc.text(title, 14, startY);
  return startY + 8;
}

/**
 * Adiciona um parágrafo de texto ao documento.
 * O texto é automaticamente dividido em múltiplas linhas se necessário.
 * 
 * @param doc - Instância do jsPDF
 * @param text - Texto a adicionar
 * @param startY - Posição Y inicial
 * @returns Posição Y após o texto
 */
export function addText(doc: jsPDF, text: string, startY: number): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  
  const pageWidth = doc.internal.pageSize.getWidth();
  // Dividir texto em linhas que caibam na largura da página
  const lines = doc.splitTextToSize(text, pageWidth - 28);
  doc.text(lines, 14, startY);
  
  return startY + lines.length * 5 + 4;
}

/**
 * Adiciona numeração de páginas a todas as páginas do documento.
 * Formato: "Página X de Y" centrado no rodapé.
 * 
 * @param doc - Instância do jsPDF
 */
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

/**
 * Finaliza e guarda o documento PDF.
 * Adiciona automaticamente a numeração de páginas antes de guardar.
 * 
 * @param doc - Instância do jsPDF
 * @param filename - Nome do ficheiro (sem extensão .pdf)
 */
export function savePdf(doc: jsPDF, filename: string): void {
  addPageNumbers(doc);
  doc.save(`${filename}.pdf`);
}

/**
 * Verifica se há espaço suficiente na página atual.
 * Se não houver, adiciona uma nova página.
 * 
 * Útil para evitar que conteúdo seja cortado entre páginas.
 * 
 * @param doc - Instância do jsPDF
 * @param currentY - Posição Y atual
 * @param minSpace - Espaço mínimo necessário (padrão: 40mm)
 * @returns Nova posição Y (20 se nova página, currentY se não)
 */
export function checkNewPage(doc: jsPDF, currentY: number, minSpace: number = 40): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Se o espaço restante é menor que o mínimo, criar nova página
  if (currentY + minSpace > pageHeight - 20) {
    doc.addPage();
    return 20; // Margem superior na nova página
  }
  
  return currentY;
}
