'use client';

import { useAuth } from '@/contexts/AuthContext';
import { usePathname } from 'next/navigation';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

const Navbar = () => {
    const { user, logout } = useAuth();
    const pathname = usePathname();

    const getPageTitle = () => {
        const path = pathname.split('/').pop() || 'Dashboard';
        return path.charAt(0) + path.slice(1).replace('-', ' ');
    };

    return (
        <div className="flex items-center justify-between h-16 px-6 bg-white border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 capitalize">
                {getPageTitle()}
            </h2>
            <div className="flex items-center space-x-4">
                <div className="flex flex-col items-end mr-2">
                    <span className="text-sm font-medium text-gray-900">{user?.UserName}</span>
                    <span className="text-xs text-gray-500">{user?.Role}</span>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative w-8 h-8 rounded-full">
                            <Avatar className="w-8 h-8">
                                <AvatarImage src="" alt={user?.UserName} />
                                <AvatarFallback>
                                    {user?.UserName?.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">{user?.UserName}</p>
                                <p className="text-xs leading-none text-muted-foreground">
                                    {user?.Email}
                                </p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>Profile</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={logout} className="text-red-600">
                            Logout
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
};

export default Navbar;
