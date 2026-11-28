import { Car, Coffee, Fuel, RadioTower, Receipt, ShoppingBasket, Store, Utensils } from 'lucide-react-native';

const RULES: { words: string[]; icon: typeof Receipt }[] = [
    { words: ['swiggy', 'zomato', 'food', 'restaurant', 'pizza', 'burger', 'lunch', 'dinner'], icon: Utensils },
    { words: ['chai', 'tea', 'coffee', 'cafe'], icon: Coffee },
    { words: ['uber', 'ola', 'rapido', 'auto', 'taxi', 'cab', 'metro', 'bus'], icon: Car },
    { words: ['bigbasket', 'blinkit', 'zepto', 'grocery', 'vegetable', 'milk'], icon: ShoppingBasket },
    { words: ['petrol', 'diesel', 'fuel', 'hpcl', 'bpcl', 'iocl'], icon: Fuel },
    { words: ['jio', 'airtel', 'vi ', 'recharge', 'broadband'], icon: RadioTower },
    { words: ['kirana', 'store', 'mart', 'shop', 'medical'], icon: Store },
];

export function iconFor(title: string) {
    const t = title.toLowerCase();
    return RULES.find(r => r.words.some(w => t.includes(w)))?.icon ?? Receipt;
}