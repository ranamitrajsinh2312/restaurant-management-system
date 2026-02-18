export type Role = 'Manager' | 'Waiter' | 'Chef' | 'Cashier';

export interface User {
    ID: string;
    UserName: string;
    Role: Role;
    Phone: string;
    Email: string;
    RestaurantID: string;
}

export interface Restaurant {
    ID: string;
    Name: string;
    Address: string;
    Email: string;
    Phone: string;
    GSTIN: string;
    FSSAI: string;
}

export interface Table {
    ID: string;
    TableNumber: string;
    Capacity: number;
    Status: 'free' | 'occupied';
    RestaurantID: string;
}

export interface MenuCategory {
    ID: string;
    Name: string;
    Description: string;
    RestaurantID: string;
}

export interface MenuItem {
    ID: string;
    Name: string;
    Price: number;
    CategoryID: string;
    CategoryName?: string;
    ImageURL?: string;
    Description?: string;
    RestaurantID: string;
}

export interface Order {
    ID: string;
    OrderNumber: string;
    TableID: string;
    TableNumber?: string;
    Status: 'pending' | 'preparing' | 'served' | 'paid';
    TotalAmount: number;
    PaidAmount?: number;
    PaymentMethod?: 'cash' | 'card' | 'upi' | 'other';
    PaymentStatus?: 'unpaid' | 'partial' | 'paid';
    RestaurantID: string;
    CreatedAt?: string;
}

export interface OrderItem {
    ID: string;
    OrderID: string;
    MenuItemID: string;
    MenuItemName?: string;
    MenuItemPrice?: number;
    Quantity: number;
    SubTotal: number;
}
