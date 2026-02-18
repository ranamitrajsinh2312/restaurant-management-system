import { Role, User } from '@/types';

const TOKEN_KEY = 'auth-token';
const USER_KEY = 'auth-user';

export const getToken = () => {
    if (typeof window !== 'undefined') {
        return localStorage.getItem(TOKEN_KEY);
    }
    return null;
};

export const setToken = (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};

export const getUser = (): User | null => {
    if (typeof window !== 'undefined') {
        const user = localStorage.getItem(USER_KEY);
        return user ? JSON.parse(user) : null;
    }
    return null;
};

export const setUser = (user: User) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const isAuthenticated = () => {
    return !!getToken();
};

export const hasRole = (roles: Role[]) => {
    const user = getUser();
    return user && roles.includes(user.Role);
};
