// src/App.jsx
import { SocketProvider } from "./context/SocketContext.jsx";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/ui/tabs.jsx";
import Home from "./pages/Home.jsx";           // student map
import ShareLocation from "./pages/ShareLocation.jsx"; // driver

export default function App() {
  return (
    <SocketProvider>
      <div className="p-4 max-w-6xl mx-auto">
        <Tabs defaultValue="student" className="space-y-4">
          <TabsList>
            <TabsTrigger value="student">Student</TabsTrigger>
            <TabsTrigger value="driver">Driver</TabsTrigger>
          </TabsList>
          <TabsContent value="student"><Home /></TabsContent>
          <TabsContent value="driver"><ShareLocation /></TabsContent>
        </Tabs>
      </div>
    </SocketProvider>
  );
}
