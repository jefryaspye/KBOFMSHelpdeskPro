import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Printer, Settings } from 'lucide-react';
import { WorkOrderLineItem } from '../types'; // Import new type
import TableSection, { ColumnDef } from './TableSection'; // Import TableSection and ColumnDef type

const WorkOrderView = () => {
  const [header, setHeader] = useState({
    title: 'WORK ORDER',
    workOrderNum: `WO-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
    date: new Date().toISOString().split('T')[0],
  });
  const [billTo, setBillTo] = useState({
    name: 'Client Name',
    company: 'Client Company Inc.',
    address: '123 Client Street, City, State, 12345',
  });
  const [lineItems, setLineItems] = useState<WorkOrderLineItem[]>([
    { id: '1', description: 'Initial consultation and diagnostics', quantity: 1, unitPrice: 150 },
    { id: '2', description: 'Network switch replacement (Model XYZ)', quantity: 1, unitPrice: 450 },
    { id: '3', description: 'Labor hours for installation & configuration', quantity: 4, unitPrice: 85 },
  ]);
  const [notes, setNotes] = useState('All work completed as per the agreed scope. Network performance has been restored.');
  const [taxRate, setTaxRate] = useState(0.06); // 6%

  // Prepare data for TableSection by adding computed 'total'
  interface WorkOrderLineItemWithTotal extends WorkOrderLineItem {
    total: number;
  }

  const displayLineItems = useMemo(() => {
    return lineItems.map(item => ({
      ...item,
      total: item.quantity * item.unitPrice,
    }));
  }, [lineItems]);

  const workOrderColumns: ColumnDef<WorkOrderLineItemWithTotal>[] = [
    { key: 'description', header: 'Description', align: 'left', width: 'w-full' },
    { key: 'quantity', header: 'Qty', align: 'right', width: 'w-24', isNumeric: true, step: '1' },
    { key: 'unitPrice', header: 'Unit Price', align: 'right', width: 'w-32', isNumeric: true, step: '0.01' },
    // FIX: 'isReadOnly' property is now part of 'ColumnDef' interface
    { key: 'total', header: 'Total', align: 'right', width: 'w-32', isReadOnly: true }, // Read-only computed column
  ];

  const subtotal = useMemo(() => lineItems.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0), [lineItems]);
  const taxAmount = subtotal * taxRate;
  const total = subtotal + taxAmount;

  const handleAddItem = () => {
    setLineItems([...lineItems, { id: Math.random().toString(36).substring(2, 9), description: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleDeleteItem = (id: string) => {
    setLineItems(lineItems.filter(item => item.id !== id));
  };

  // This handler receives the full updated array from TableSection
  const handleLineItemsUpdate = (updatedItems: WorkOrderLineItemWithTotal[]) => {
    setLineItems(updatedItems.map(item => ({
      id: item.id,
      description: item.description,
      quantity: parseFloat(String(item.quantity)) || 0, // Ensure numeric parsing
      unitPrice: parseFloat(String(item.unitPrice)) || 0, // Ensure numeric parsing
    })));
  };

  const handleHeaderChange = (field: keyof typeof header, value: string) => {
    setHeader(prev => ({ ...prev, [field]: value }));
  };

  const handleBillToChange = (field: keyof typeof billTo, value: string) => {
    setBillTo(prev => ({ ...prev, [field]: value }));
  };
  
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 md:p-8 bg-gray-100 dark:bg-black/20 print:bg-white">
        <style>
          {`
            @media print {
              .no-print { display: none; }
              body { background-color: white !important; }
              .printable-area { 
                box-shadow: none !important; 
                border: none !important; 
                margin: 0 !important;
                padding: 0 !important;
                border-radius: 0 !important;
              }
              input, textarea {
                  border: none !important;
                  box-shadow: none !important;
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                  padding: 0 !important; /* Ensure no padding in print */
              }
              /* Specific styles for TableSection in print */
              .printable-area .table-section-wrapper thead th {
                  border-color: black !important;
                  background-color: white !important;
                  color: black !important;
              }
              .printable-area .table-section-wrapper tbody td {
                  border-color: black !important;
                  color: black !important;
              }
              .printable-area .table-section-wrapper tbody tr:nth-child(even) {
                  background-color: #f9f9f9 !important; /* Light stripe for readability */
              }
            }
          `}
        </style>

        <div className="flex justify-end mb-4 gap-2 no-print">
            <button onClick={handlePrint} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors">
                <Printer size={16} /> Print Work Order
            </button>
        </div>

        <div className="printable-area max-w-4xl mx-auto bg-white dark:bg-neutral-900 rounded-lg shadow-2xl p-8 md:p-12 border border-gray-200 dark:border-neutral-800">
            <header className="flex justify-between items-start pb-8 border-b border-gray-200 dark:border-neutral-700">
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tight text-gray-800 dark:text-white">
                        <input value={header.title} onChange={(e) => handleHeaderChange('title', e.target.value)} className="font-black uppercase tracking-tight w-full bg-transparent outline-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1" />
                    </h1>
                    <div className="mt-2 text-gray-500 dark:text-gray-400">
                        <span className="font-bold">#</span>
                        <input value={header.workOrderNum} onChange={(e) => handleHeaderChange('workOrderNum', e.target.value)} className="inline-block w-48 bg-transparent outline-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1" />
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-lg font-bold text-gray-600 dark:text-gray-300">KBO Facility Management</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">123 Service Lane, Kuala Lumpur</p>
                    <div className="mt-4">
                        <label className="text-xs font-bold text-gray-400">DATE</label>
                        <input type="date" value={header.date} onChange={(e) => handleHeaderChange('date', e.target.value)} className="block w-full bg-transparent text-right font-medium text-gray-800 dark:text-white outline-none p-1 focus:bg-gray-100 dark:focus:bg-neutral-800 rounded" />
                    </div>
                </div>
            </header>

            <section className="mt-8">
                <h3 className="text-xs font-bold uppercase text-gray-400 mb-2">BILL TO</h3>
                <div className="text-gray-800 dark:text-white">
                    <input value={billTo.name} onChange={(e) => handleBillToChange('name', e.target.value)} placeholder="Client Name" className="font-bold text-lg w-full bg-transparent outline-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1" />
                    <input value={billTo.company} onChange={(e) => handleBillToChange('company', e.target.value)} placeholder="Company" className="w-full bg-transparent outline-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1" />
                    <textarea value={billTo.address} onChange={(e) => handleBillToChange('address', e.target.value)} placeholder="Address" rows={3} className="w-full bg-transparent outline-none resize-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1" />
                </div>
            </section>

            <section className="mt-10 table-section-wrapper"> {/* Wrapper for print styling */}
              <TableSection<WorkOrderLineItemWithTotal>
                title="" 
                data={displayLineItems}
                columns={workOrderColumns}
                onUpdate={handleLineItemsUpdate}
                onAdd={handleAddItem}
                onDelete={handleDeleteItem}
                isPrintPreview={false} // Will be dynamically set by Print Button / Parent
                isReadOnly={false} 
              />
            </section>

            <section className="mt-10 flex justify-end">
                <div className="w-full max-w-xs space-y-2 text-gray-700 dark:text-gray-300">
                    <div className="flex justify-between font-medium">
                        <span>Subtotal</span>
                        <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-t border-gray-100 dark:border-neutral-800 py-2">
                        <span>Tax ({ (taxRate * 100).toFixed(0) }%)</span>
                        <span>${taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-black text-2xl text-gray-900 dark:text-white pt-2">
                        <span>TOTAL</span>
                        <span>${total.toFixed(2)}</span>
                    </div>
                </div>
            </section>

            <section className="mt-12">
                <h3 className="text-xs font-bold uppercase text-gray-400 mb-2">Notes</h3>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add any additional notes here..." rows={4} className="w-full bg-transparent outline-none resize-none focus:bg-gray-100 dark:focus:bg-neutral-800 rounded px-1 -mx-1 text-sm text-gray-600 dark:text-gray-400" />
            </section>

            <footer className="mt-20 text-center text-xs text-gray-400 border-t border-gray-100 dark:border-neutral-800 pt-6">
                <p>Thank you for your business. Please contact us with any questions regarding this work order.</p>
                <p className="font-bold mt-1">KBO Facility Management Services</p>
            </footer>
        </div>
    </div>
  );
};

export default WorkOrderView;