// src/components/layout/AppShell.jsx
import { NavigationMenu, NavigationMenuItem, NavigationMenuList } from "../../components/ui/navigation-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Badge } from "../../components/ui/badge";

export function AppShell({ room, setRoom, lastUpdate }) {
    const stale = !lastUpdate || Date.now() - lastUpdate > 60000;
    return (
        <header className="w-full border-b">
            <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
                <NavigationMenu>
                    <NavigationMenuList>
                        <NavigationMenuItem><div className="font-semibold">Campus Bus Tracker</div></NavigationMenuItem>
                    </NavigationMenuList>
                </NavigationMenu>
                <Select value={room} onValueChange={setRoom}>
                    <SelectTrigger className="w-[220px]"><SelectValue placeholder="Choose route or bus" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="route:A">Route A</SelectItem>
                        <SelectItem value="route:B">Route B</SelectItem>
                        <SelectItem value="bus:BUS_1">Bus 1</SelectItem>
                        <SelectItem value="bus:BUS_2">Bus 2</SelectItem>
                    </SelectContent>
                </Select>
                <Badge variant={stale ? "secondary" : "default"} className="ml-2">
                    {lastUpdate ? `Updated ${Math.floor((Date.now() - lastUpdate) / 1000)}s ago` : "Waiting..."}
                </Badge>
                <div className="ml-auto text-sm text-muted-foreground">Live</div>
            </div>
        </header>
    );
}
