import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TaskArea, TaskItem } from '../types/task';
import { formatDateES, getTodayISO, isOverdue } from './dates';

export function exportPendingTasksToPdf(
  tasks: TaskItem[],
  userName: string,
  areaFilter: 'all' | TaskArea = 'all',
): void {
  const pendingTasks = tasks
    .filter((t) => {
      if (t.status === 'Respondido/Resuelto') return false;
      if (areaFilter !== 'all' && (t.area || 'Profesional') !== areaFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.requestedAt.localeCompare(a.requestedAt);
    });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const today = getTodayISO();
  const urgentCount = pendingTasks.filter((t) => t.isUrgent).length;

  // Cabecera visual
  doc.setFillColor(79, 70, 229); // Indigo-600
  doc.rect(0, 0, 297, 26, 'F');

  const areaLabel = areaFilter === 'all' ? 'Todas las áreas' : `Área ${areaFilter}`;

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text(`Listado de Tareas Pendientes · ${areaLabel}`, 14, 12);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Generado el ${formatDateES(today)}  ·  Usuario: ${userName}  ·  Total: ${pendingTasks.length} pendientes (${urgentCount} urgentes)`,
    14,
    19.5,
  );

  if (pendingTasks.length === 0) {
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(12);
    doc.text('No hay tareas pendientes en este momento.', 14, 42);
    doc.save(`tareas-pendientes-${today}.pdf`);
    return;
  }

  const rows = pendingTasks.map((t) => {
    const areaText = t.area === 'Personal' ? 'Personal' : 'Profesional';
    const taskDetail = t.description
      ? `[${areaText}] ${t.title}\n${t.description}`
      : `[${areaText}] ${t.title}`;
    const requester = [t.requestedBy || '—', `Pedido: ${formatDateES(t.requestedAt)}`].join('\n');
    const delegates =
      t.delegatedTo && t.delegatedTo.length > 0
        ? t.delegatedTo.map((p) => p.name || p.email).join(', ')
        : 'Sin delegar';
    const dueLabel = t.dueDate
      ? `${formatDateES(t.dueDate)}${isOverdue(t.dueDate, t.status) ? ' (Vencida)' : ''}`
      : '—';

    return [
      t.isUrgent ? 'URGENTE' : 'Normal',
      taskDetail,
      t.status,
      requester,
      delegates,
      dueLabel,
    ];
  });

  autoTable(doc, {
    startY: 32,
    head: [['Prioridad', 'Tarea y descripción', 'Estado', 'Solicitante / Fecha', 'Delegado a', 'Fecha objetivo']],
    body: rows,
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
      valign: 'top',
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    columnStyles: {
      0: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 98 },
      2: { cellWidth: 36 },
      3: { cellWidth: 42 },
      4: { cellWidth: 44 },
      5: { cellWidth: 27 },
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return;
      const task = pendingTasks[data.row.index];
      if (task?.isUrgent) {
        data.cell.styles.fillColor = [255, 241, 242]; // Rose-50
        if (data.column.index === 0) {
          data.cell.styles.textColor = [190, 18, 60]; // Rose-700
        }
      } else if (data.column.index === 0) {
        data.cell.styles.textColor = [100, 116, 139];
        data.cell.styles.fontStyle = 'normal';
      }

      if (data.column.index === 5 && task && isOverdue(task.dueDate, task.status)) {
        data.cell.styles.textColor = [190, 18, 60];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      const pageCount = doc.getNumberOfPages();
      const pageCurrent = doc.getCurrentPageInfo().pageNumber;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Gestor de Tareas · Página ${pageCurrent} de ${pageCount}`,
        doc.internal.pageSize.getWidth() - 14,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'right' },
      );
    },
  });

  doc.save(`tareas-pendientes-${today}.pdf`);
}
