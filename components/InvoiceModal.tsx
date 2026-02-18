'use client';

import { Order, OrderItem, Restaurant } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, Download } from 'lucide-react';

interface InvoiceModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    order: Order | null;
    orderItems: OrderItem[];
    restaurant?: Restaurant | null;
}

export default function InvoiceModal({ 
    open, 
    onOpenChange, 
    order, 
    orderItems,
    restaurant 
}: InvoiceModalProps) {
    
    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        // Simple download as HTML
        const content = document.getElementById('invoice-content')?.innerHTML || '';
        const blob = new Blob([`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice ${order?.OrderNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
                    .total { font-size: 1.5em; font-weight: bold; }
                </style>
            </head>
            <body>${content}</body>
            </html>
        `], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${order?.OrderNumber}.html`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!order) return null;

    const subtotal = orderItems.reduce((sum, item) => sum + item.SubTotal, 0);
    const tax = 0; // You can add tax calculation here
    const total = subtotal + tax;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto print:shadow-none">
                <DialogHeader className="print:hidden">
                    <DialogTitle>Invoice / Receipt</DialogTitle>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={handlePrint} size="sm" className="flex items-center gap-2">
                            <Printer className="w-4 h-4" />
                            Print
                        </Button>
                        <Button onClick={handleDownload} size="sm" variant="outline" className="flex items-center gap-2">
                            <Download className="w-4 h-4" />
                            Download
                        </Button>
                    </div>
                </DialogHeader>

                <div id="invoice-content" className="p-6 bg-white">
                    {/* Restaurant Header */}
                    <div className="text-center mb-6 border-b-2 pb-4">
                        <h1 className="text-3xl font-bold">{restaurant?.Name || 'Restaurant Name'}</h1>
                        <p className="text-sm text-gray-600 mt-2">{restaurant?.Address || 'Address'}</p>
                        <p className="text-sm text-gray-600">
                            Phone: {restaurant?.Phone || 'N/A'} | Email: {restaurant?.Email || 'N/A'}
                        </p>
                        {restaurant?.GSTIN && (
                            <p className="text-sm text-gray-600">GSTIN: {restaurant.GSTIN}</p>
                        )}
                        {restaurant?.FSSAI && (
                            <p className="text-sm text-gray-600">FSSAI: {restaurant.FSSAI}</p>
                        )}
                    </div>

                    {/* Invoice Details */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                            <p className="text-sm font-semibold">Invoice Number:</p>
                            <p className="font-mono">{order.OrderNumber}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-semibold">Date:</p>
                            <p>{order.CreatedAt ? new Date(order.CreatedAt).toLocaleDateString() : new Date().toLocaleDateString()}</p>
                            <p className="text-sm">{order.CreatedAt ? new Date(order.CreatedAt).toLocaleTimeString() : new Date().toLocaleTimeString()}</p>
                        </div>
                        <div>
                            <p className="text-sm font-semibold">Table Number:</p>
                            <p>{order.TableNumber || 'N/A'}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-semibold">Status:</p>
                            <p className="capitalize">{order.Status}</p>
                        </div>
                    </div>

                    {/* Items Table */}
                    <table className="w-full mb-6">
                        <thead>
                            <tr className="border-b-2 border-gray-300">
                                <th className="text-left py-2">Item</th>
                                <th className="text-center py-2">Qty</th>
                                <th className="text-right py-2">Price</th>
                                <th className="text-right py-2">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orderItems.map((item) => (
                                <tr key={item.ID} className="border-b border-gray-200">
                                    <td className="py-2">{item.MenuItemName || 'Unknown Item'}</td>
                                    <td className="text-center py-2">{item.Quantity}</td>
                                    <td className="text-right py-2">${(item.MenuItemPrice || 0).toFixed(2)}</td>
                                    <td className="text-right py-2">${item.SubTotal.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Totals */}
                    <div className="flex justify-end mb-6">
                        <div className="w-64 space-y-2">
                            <div className="flex justify-between py-1">
                                <span className="text-gray-600">Subtotal:</span>
                                <span className="font-medium">${subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-1">
                                <span className="text-gray-600">Tax:</span>
                                <span className="font-medium">${tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-t-2 border-gray-300">
                                <span className="text-lg font-bold">Total:</span>
                                <span className="text-lg font-bold">${total.toFixed(2)}</span>
                            </div>
                            {order.PaidAmount && order.PaidAmount > 0 && (
                                <>
                                    <div className="flex justify-between py-1 text-green-600">
                                        <span className="font-medium">Paid:</span>
                                        <span className="font-medium">${order.PaidAmount.toFixed(2)}</span>
                                    </div>
                                    {order.PaidAmount < total && (
                                        <div className="flex justify-between py-1 text-orange-600">
                                            <span className="font-medium">Balance Due:</span>
                                            <span className="font-medium">${(total - order.PaidAmount).toFixed(2)}</span>
                                        </div>
                                    )}
                                    {order.PaymentMethod && (
                                        <div className="flex justify-between py-1 text-sm">
                                            <span className="text-gray-600">Payment Method:</span>
                                            <span className="uppercase font-medium">{order.PaymentMethod}</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="text-center text-sm text-gray-600 border-t pt-4">
                        <p>Thank you for dining with us!</p>
                        <p className="mt-2">This is a computer-generated invoice.</p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
