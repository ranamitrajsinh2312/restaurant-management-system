'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/axios';
import { Restaurant } from '@/types';
import { toast } from 'sonner';
import { Store, Pencil, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const restaurantSchema = z.object({
    Name: z.string().min(1, 'Name is required'),
    Address: z.string().min(1, 'Address is required'),
    Email: z.string().email('Invalid email'),
    Phone: z.string().min(10, 'Phone must be at least 10 digits'),
    GSTIN: z.string().optional(),
    FSSAI: z.string().optional(),
});

type RestaurantFormValues = z.infer<typeof restaurantSchema>;

export default function RestaurantsPage() {
    const { user } = useAuth();
    const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    const form = useForm<RestaurantFormValues>({
        resolver: zodResolver(restaurantSchema),
        defaultValues: {
            Name: '',
            Address: '',
            Email: '',
            Phone: '',
            GSTIN: '',
            FSSAI: '',
        },
    });

    const fetchRestaurant = async () => {
        try {
            const response = await api.get('/restaurants');
            // The API returns an array, we'll take the first one
            const data = response.data.data?.[0];
            if (data) {
                setRestaurant(data);
                form.reset({
                    Name: data.Name,
                    Address: data.Address,
                    Email: data.Email,
                    Phone: data.Phone,
                    GSTIN: data.GSTIN || '',
                    FSSAI: data.FSSAI || '',
                });
            }
        } catch {
            toast.error('Failed to fetch restaurant details');
        }
    };

    useEffect(() => {
        fetchRestaurant();
    }, []);

    const handleFormSubmit = async (values: RestaurantFormValues) => {
        if (!restaurant) return;
        try {
            await api.patch(`/restaurants/${restaurant.ID}`, values);
            toast.success('Restaurant details updated');
            setIsEditing(false);
            fetchRestaurant();
        } catch {
            toast.error('Failed to update restaurant details');
        }
    };

    if (user?.Role !== 'Manager') {
        return (
            <div className="flex flex-col items-center justify-center h-full">
                <h2 className="text-xl font-bold">Access Denied</h2>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Restaurant Settings</h1>
                    <p className="text-muted-foreground text-sm">Manage your restaurant&apos;s public information</p>
                </div>
                {!isEditing && (
                    <Button onClick={() => setIsEditing(true)} className="flex items-center gap-2">
                        <Pencil className="w-4 h-4" />
                        Edit Info
                    </Button>
                )}
            </div>

            <Card className="border-gray-200 shadow-sm">
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-100 rounded-lg">
                            <Store className="w-6 h-6 text-gray-900" />
                        </div>
                        <div>
                            <CardTitle>{restaurant?.Name || 'Loading...'}</CardTitle>
                            <CardDescription>{restaurant?.Address || '...'}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormField
                                    control={form.control}
                                    name="Name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Restaurant Name</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="Email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Email Address</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="Phone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Phone Number</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="Address"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Full Address</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="GSTIN"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>GSTIN</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="FSSAI"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>FSSAI License No.</FormLabel>
                                            <FormControl>
                                                <Input {...field} disabled={!isEditing} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {isEditing && (
                                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                                    <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit">
                                        <Save className="w-4 h-4 mr-2" />
                                        Save Information
                                    </Button>
                                </div>
                            )}
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
