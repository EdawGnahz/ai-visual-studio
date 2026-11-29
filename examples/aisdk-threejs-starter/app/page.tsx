"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Environment, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Loader2, Send } from "lucide-react";
import { Suspense, useState } from "react";
import { DefaultChatTransport } from "ai";
import { useChat } from "@ai-sdk/react";
import { extractObjects, strip3DObjects } from "@/lib/utils";

export default function Page() {
  const [sceneObjects, setSceneObjects] = useState<any[]>([]);

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    onFinish: (response) => {
      try {
        const content =
          response.message.parts.find((part) => part.type === "text")?.text ||
          "";
        const objectMatch = content.match(/\[3D_OBJECT\](.*?)\[\/3D_OBJECT\]/s);
        if (objectMatch) {
          setSceneObjects((current) => [
            ...current,
            ...extractObjects(content),
          ]);
        }
      } catch (error) {
        console.log("No 3D object data found in response");
      }
      console.log(JSON.stringify(response.messages));
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const message = formData.get("message") as string;
    if (message.trim()) {
      sendMessage({ text: message });
      (e.target as HTMLFormElement).reset();
    }
  };

  return (
    <div className="h-screen flex">
      <div className="flex-1 relative">
        <EditWindow data={sceneObjects} />
        <div className="absolute top-4 left-4 bg-background/80 backdrop-blur-sm rounded-lg p-4 max-w-sm">
          <h2 className="font-semibold mb-2">AI-Generated 3D Scene</h2>
          <p className="text-sm text-muted-foreground">
            Chat with AI to create and manipulate 3D objects. Try saying
            &quot;add a red cube&quot; or &quot;create a spinning sphere&quot;!
          </p>
          <div className="mt-2 text-xs text-muted-foreground">
            Objects in scene: {sceneObjects.length}
          </div>
        </div>
      </div>
      <div className="w-96 border-l bg-background flex flex-col">
        <div className="p-4 border-b">
          <h1 className="font-semibold">AI 3D Assistant</h1>
          <p className="text-sm text-muted-foreground">
            Describe 3D objects and I&apos;ll create them for you!
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <Card
                className={`py-1 max-w-[80%] ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : ""
                }`}
              >
                <CardContent className="px-3 py-1">
                  {message.parts.map((part, index) => {
                    if (part.type === "text") {
                      return (
                        <p key={index} className="text-sm whitespace-pre-wrap">
                          {strip3DObjects(part.text)}
                        </p>
                      );
                    }
                    return null;
                  })}
                </CardContent>
              </Card>
            </div>
          ))}
          {status === "submitted" && (
            <div className="flex justify-start">
              <Card>
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">AI is thinking...</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
        <div className="p-4 border-t">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              name="message"
              placeholder="Describe a 3D object..."
              disabled={status === "submitted"}
              className="flex-1"
            />
            <Button type="submit" disabled={status === "submitted"} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-2 flex flex-wrap gap-1">
            {[
              "Add a blue sphere",
              "Add some trees around",
              "Make a car",
              "create a pyramid with boxes",
            ].map((suggestion) => (
              <Button
                key={suggestion}
                variant="outline"
                size="sm"
                className="text-xs bg-transparent"
                onClick={() => {
                  sendMessage({ text: suggestion });
                }}
                disabled={status === "submitted"}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditWindow({ data }) {
  return (
    <Canvas camera={{ position: [5, 5, 5], fov: 60 }}>
      <Suspense fallback={null}>
        <Environment preset="studio" />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#C1856D" />
        </mesh>
        <group>
          {data.map((obj) => (
            <ObjectMesh key={obj.id} {...obj} />
          ))}
        </group>
        <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
      </Suspense>
    </Canvas>
  );
}

function ObjectMesh({ type, position, rotation, color, args }) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      {type === "box" && (
        <boxGeometry args={args as [number, number, number]} />
      )}
      {type === "sphere" && (
        <sphereGeometry args={args as [number, number, number]} />
      )}
      {type === "cylinder" && (
        <cylinderGeometry args={args as [number, number, number, number]} />
      )}
      {type === "cone" && (
        <coneGeometry args={args as [number, number, number]} />
      )}
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
    </mesh>
  );
}
