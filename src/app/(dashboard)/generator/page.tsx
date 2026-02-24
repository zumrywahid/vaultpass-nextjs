"use client";

import { useState, useCallback } from "react";
import {
  generatePassword as generateLocal,
  calculateEntropy,
  getCharType,
  type PasswordOptions,
  type PasswordResult,
} from "@/lib/password-generator";
import { generatePassword as generateViaApi } from "@/lib/api";
import { PasswordStrengthBar } from "@/components/password-strength-bar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Copy,
  RefreshCw,
  Trash2,
  Clock,
  Shield,
  Monitor,
  Server,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface HistoryEntry {
  password: string;
  timestamp: Date;
  entropy: number;
  source: "client" | "api";
}

const CHAR_COLORS: Record<string, string> = {
  uppercase: "text-blue-600 dark:text-blue-400",
  lowercase: "text-foreground",
  number: "text-amber-600 dark:text-amber-400",
  symbol: "text-rose-600 dark:text-rose-400",
};

const DEFAULT_OPTIONS: PasswordOptions = {
  length: 16,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

function createInitialResult(): PasswordResult {
  return generateLocal(DEFAULT_OPTIONS);
}

export default function GeneratorPage() {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<PasswordResult>(createInitialResult);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [useApi, setUseApi] = useState(false);
  const [loading, setLoading] = useState(false);

  function addToHistory(
    password: string,
    entropy: number,
    source: "client" | "api"
  ) {
    setHistory((prev) => {
      const next = [
        { password, timestamp: new Date(), entropy, source },
        ...prev,
      ];
      return next.slice(0, 10);
    });
  }

  const generate = useCallback(async () => {
    if (useApi) {
      setLoading(true);
      try {
        const response = await generateViaApi({
          length: options.length,
          uppercase: options.uppercase,
          lowercase: options.lowercase,
          numbers: options.numbers,
          symbols: options.symbols,
        });
        const entropy = calculateEntropy(options);
        const newResult: PasswordResult = {
          password: response.password,
          entropy,
          strength:
            entropy < 40
              ? "weak"
              : entropy < 60
                ? "fair"
                : entropy < 80
                  ? "strong"
                  : "very-strong",
        };
        setResult(newResult);
        addToHistory(newResult.password, newResult.entropy, "api");
      } catch {
        toast.error("API unavailable. Falling back to client-side generation.");
        const newResult = generateLocal(options);
        setResult(newResult);
        addToHistory(newResult.password, newResult.entropy, "client");
      } finally {
        setLoading(false);
      }
    } else {
      const newResult = generateLocal(options);
      setResult(newResult);
      addToHistory(newResult.password, newResult.entropy, "client");
    }
  }, [options, useApi]);

  const copyToClipboard = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  const toggleOption = (key: keyof Omit<PasswordOptions, "length">) => {
    setOptions((prev) => {
      const enabledCount = [
        prev.uppercase,
        prev.lowercase,
        prev.numbers,
        prev.symbols,
      ].filter(Boolean).length;

      if (prev[key] && enabledCount <= 1) {
        toast.error("At least one character type must be enabled");
        return prev;
      }

      return { ...prev, [key]: !prev[key] };
    });
  };

  const entropy = calculateEntropy(options);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Password Generator
        </h1>
        <p className="text-muted-foreground">
          Generate strong, cryptographically secure passwords
        </p>
      </div>

      {/* Generated Password Display */}
      <Card>
        <CardContent className="space-y-4">
          <div className="min-h-[3.5rem] overflow-x-auto rounded-lg border bg-muted/50 p-4">
            {loading ? (
              <div className="flex items-center justify-center py-1">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <p className="break-all font-mono text-lg leading-relaxed tracking-wider">
                {result.password.split("").map((char, i) => (
                  <span key={i} className={CHAR_COLORS[getCharType(char)]}>
                    {char}
                  </span>
                ))}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => copyToClipboard(result.password)}
              variant="default"
              className="flex-1"
              disabled={loading}
            >
              <Copy />
              Copy
            </Button>
            <Button
              onClick={generate}
              variant="outline"
              className="flex-1"
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <RefreshCw />
              )}
              Regenerate
            </Button>
          </div>

          {!loading && (
            <PasswordStrengthBar entropy={result.entropy} />
          )}
        </CardContent>
      </Card>

      {/* Configuration Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            Configuration
          </CardTitle>
          <CardDescription>
            Customize your password generation rules
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Generation Source */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2">
              {useApi ? (
                <Server className="size-4 text-muted-foreground" />
              ) : (
                <Monitor className="size-4 text-muted-foreground" />
              )}
              <div className="space-y-0.5">
                <Label htmlFor="source" className="cursor-pointer">
                  {useApi ? "Server-Side Generation" : "Client-Side Generation"}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {useApi
                    ? "Generated via backend API"
                    : "Generated locally using WebCrypto"}
                </p>
              </div>
            </div>
            <Switch
              id="source"
              checked={useApi}
              onCheckedChange={setUseApi}
            />
          </div>

          {/* Length Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="length">Password Length</Label>
              <span className="rounded-md bg-muted px-2.5 py-0.5 text-sm font-medium tabular-nums">
                {options.length}
              </span>
            </div>
            <input
              id="length"
              type="range"
              min={8}
              max={128}
              value={options.length}
              onChange={(e) =>
                setOptions((prev) => ({
                  ...prev,
                  length: parseInt(e.target.value, 10),
                }))
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>8</span>
              <span>128</span>
            </div>
          </div>

          {/* Character Type Toggles */}
          <div className="space-y-4">
            <Label>Character Types</Label>

            <div className="grid gap-3">
              <ToggleRow
                id="uppercase"
                label="Uppercase Letters"
                description="A-Z"
                checked={options.uppercase}
                onCheckedChange={() => toggleOption("uppercase")}
              />
              <ToggleRow
                id="lowercase"
                label="Lowercase Letters"
                description="a-z"
                checked={options.lowercase}
                onCheckedChange={() => toggleOption("lowercase")}
              />
              <ToggleRow
                id="numbers"
                label="Numbers"
                description="0-9"
                checked={options.numbers}
                onCheckedChange={() => toggleOption("numbers")}
              />
              <ToggleRow
                id="symbols"
                label="Symbols"
                description="!@#$%^&*..."
                checked={options.symbols}
                onCheckedChange={() => toggleOption("symbols")}
              />
            </div>
          </div>

          {/* Entropy Display */}
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Estimated entropy</span>
              <span className="font-medium tabular-nums">
                {entropy.toFixed(1)} bits
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generation History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="size-5" />
                History
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setHistory([])}
                className="text-muted-foreground"
              >
                <Trash2 />
                Clear
              </Button>
            </div>
            <CardDescription>
              Last {history.length} generated passwords (session only)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {history.map((entry, index) => (
                <div
                  key={`${entry.timestamp.getTime()}-${index}`}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm">
                      {entry.password}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.timestamp.toLocaleTimeString()} &middot;{" "}
                      {entry.entropy.toFixed(0)} bits
                      {entry.source === "api" && (
                        <span className="ml-1.5 text-muted-foreground/70">
                          &middot; via API
                        </span>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => copyToClipboard(entry.password)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="cursor-pointer">
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
