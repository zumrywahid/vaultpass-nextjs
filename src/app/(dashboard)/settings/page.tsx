"use client";

import { useState, useRef } from "react";
import { useSettings, type LockTimeout } from "@/hooks/use-settings";
import {
  performSync,
  getLastSyncedAt,
  type SyncStatus,
} from "@/lib/sync";
import {
  entriesToCsv,
  csvToEntries,
  downloadCsv,
  readFileAsText,
} from "@/lib/csv";
import type { VaultEntry } from "@/types";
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
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  User,
  RefreshCw,
  Cloud,
  Download,
  Upload,
  Shield,
  Lock,
  ClipboardX,
  Eye,
  LogOut,
  Info,
  AlertTriangle,
  Loader2,
  ExternalLink,
  FileDown,
  FileUp,
} from "lucide-react";
import { toast } from "sonner";

const LOCK_OPTIONS: { value: LockTimeout; label: string }[] = [
  { value: "5", label: "5 minutes" },
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "60", label: "1 hour" },
  { value: "never", label: "Never" },
];

const RELATED_PROJECTS = [
  {
    name: "Backend API",
    description: "Go sync service",
    url: "https://github.com/zumrywahid/vaultpass-go",
  },
  {
    name: "iOS App",
    description: "Native Swift client",
    url: "https://github.com/zumrywahid/vaultpass-ios",
  },
  {
    name: "Android App",
    description: "Native Kotlin client",
    url: "https://github.com/zumrywahid/vaultpass-android",
  },
];

export default function SettingsPage() {
  const { settings, updateSettings, loaded } = useSettings();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [importCount, setImportCount] = useState<number | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSync = async () => {
    setSyncStatus("syncing");
    try {
      // TODO: Pass actual local entries once vault context is available
      await performSync([]);
      setSyncStatus("synced");
      toast.success("Vault synced successfully");
    } catch {
      setSyncStatus("error");
      toast.error("Sync failed. Please try again.");
    }
  };

  const handleExport = () => {
    // TODO: Replace with actual decrypted vault entries once vault context is available
    const entries: VaultEntry[] = [];
    if (entries.length === 0) {
      toast.error("No entries to export");
      return;
    }
    const csv = entriesToCsv(entries);
    const date = new Date().toISOString().split("T")[0];
    downloadCsv(csv, `vaultpass-export-${date}.csv`);
    toast.success("Vault exported successfully");
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await readFileAsText(file);
      const entries = csvToEntries(text);
      setImportCount(entries.length);
      setImportFileName(file.name);
    } catch {
      toast.error("Failed to read file");
      setImportCount(null);
      setImportFileName(null);
    }

    // Reset input so the same file can be re-selected
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImportConfirm = () => {
    // TODO: Process imported entries once vault context is available
    toast.success(`Imported ${importCount} entries`);
    setImportCount(null);
    setImportFileName(null);
  };

  const handleLogout = () => {
    // TODO: Wire up to auth context once available
    toast.success("Logged out");
  };

  const lastSynced = getLastSyncedAt();

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your preferences, sync, and account
        </p>
      </div>

      {/* Account Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="size-5" />
            Account
          </CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Email</p>
              {/* TODO: Replace with actual user email from auth context */}
              <p className="text-sm text-muted-foreground">
                user@example.com
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Member since</p>
              {/* TODO: Replace with actual creation date from auth context */}
              <p className="text-sm text-muted-foreground">--</p>
            </div>
          </div>
          <Separator />
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" className="w-full">
                <LogOut />
                Log Out
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Out</DialogTitle>
                <DialogDescription>
                  Are you sure you want to log out? Any unsynced changes will
                  remain on this device.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="destructive" onClick={handleLogout}>
                    Log Out
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Sync Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="size-5" />
            Sync
          </CardTitle>
          <CardDescription>
            Encrypted cloud sync with the VaultPass backend
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Sync Status</p>
              <p className="text-sm text-muted-foreground">
                {syncStatus === "syncing" && "Syncing..."}
                {syncStatus === "synced" &&
                  `Last synced ${lastSynced ? new Date(lastSynced).toLocaleString() : "just now"}`}
                {syncStatus === "error" && "Sync failed"}
                {syncStatus === "idle" &&
                  (lastSynced
                    ? `Last synced ${new Date(lastSynced).toLocaleString()}`
                    : "Not synced yet")}
              </p>
            </div>
            <div
              className={`size-2.5 rounded-full ${
                syncStatus === "syncing"
                  ? "animate-pulse bg-amber-500"
                  : syncStatus === "synced"
                    ? "bg-green-500"
                    : syncStatus === "error"
                      ? "bg-red-500"
                      : "bg-muted-foreground/40"
              }`}
            />
          </div>

          <Button
            onClick={handleSync}
            variant="outline"
            className="w-full"
            disabled={syncStatus === "syncing"}
          >
            {syncStatus === "syncing" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            Sync Now
          </Button>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="auto-sync" className="cursor-pointer">
                Auto-Sync
              </Label>
              <p className="text-xs text-muted-foreground">
                Automatically sync changes in the background
              </p>
            </div>
            <Switch
              id="auto-sync"
              checked={settings.autoSync}
              onCheckedChange={(checked) =>
                updateSettings({ autoSync: checked === true })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Import/Export Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="size-5" />
            Import & Export
          </CardTitle>
          <CardDescription>
            Transfer your vault data via CSV files
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Export */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full">
                <FileDown />
                Export as CSV
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Export Vault</DialogTitle>
                <DialogDescription>
                  This will export all vault entries as an unencrypted CSV file.
                  The file will contain plaintext passwords. Handle it with care.
                </DialogDescription>
              </DialogHeader>
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertTitle>Security Warning</AlertTitle>
                <AlertDescription>
                  The exported file contains plaintext passwords. Delete it
                  after use and never share it.
                </AlertDescription>
              </Alert>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button onClick={handleExport}>
                    <Download />
                    Export
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Separator />

          {/* Import */}
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileSelect}
              className="hidden"
              id="csv-import"
            />
            <Button
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp />
              Import from CSV
            </Button>

            {importCount !== null && importFileName && (
              <Dialog
                open={importCount !== null}
                onOpenChange={(open) => {
                  if (!open) {
                    setImportCount(null);
                    setImportFileName(null);
                  }
                }}
              >
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import Entries</DialogTitle>
                    <DialogDescription>
                      Found {importCount} entries in &quot;{importFileName}&quot;.
                      These will be added to your vault.
                    </DialogDescription>
                  </DialogHeader>
                  {importCount === 0 && (
                    <Alert>
                      <Info className="size-4" />
                      <AlertTitle>No entries found</AlertTitle>
                      <AlertDescription>
                        The CSV file is empty or has an unrecognized format.
                        Expected columns: title, username, password, url, notes.
                      </AlertDescription>
                    </Alert>
                  )}
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setImportCount(null);
                        setImportFileName(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleImportConfirm}
                      disabled={importCount === 0}
                    >
                      <Upload />
                      Import {importCount} {importCount === 1 ? "Entry" : "Entries"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Security Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="size-5" />
            Security
          </CardTitle>
          <CardDescription>
            Configure security and privacy preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <Lock className="size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <Label htmlFor="lock-timeout">Auto-Lock Timeout</Label>
                <p className="text-xs text-muted-foreground">
                  Lock the vault after inactivity
                </p>
              </div>
            </div>
            <Select
              value={settings.autoLockTimeout}
              onValueChange={(value) =>
                updateSettings({ autoLockTimeout: value as LockTimeout })
              }
            >
              <SelectTrigger id="lock-timeout" className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCK_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <ClipboardX className="size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <Label htmlFor="clear-clipboard" className="cursor-pointer">
                  Clear Clipboard
                </Label>
                <p className="text-xs text-muted-foreground">
                  Auto-clear copied passwords after 30 seconds
                </p>
              </div>
            </div>
            <Switch
              id="clear-clipboard"
              checked={settings.clearClipboard}
              onCheckedChange={(checked) =>
                updateSettings({ clearClipboard: checked === true })
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <Eye className="size-4 text-muted-foreground" />
              <div className="space-y-0.5">
                <Label htmlFor="show-passwords" className="cursor-pointer">
                  Show Passwords
                </Label>
                <p className="text-xs text-muted-foreground">
                  Display passwords in plain text by default
                </p>
              </div>
            </div>
            <Switch
              id="show-passwords"
              checked={settings.showPasswords}
              onCheckedChange={(checked) =>
                updateSettings({ showPasswords: checked === true })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* About Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="size-5" />
            About
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Version</p>
            <p className="text-sm text-muted-foreground">1.0.0</p>
          </div>

          <Separator />

          <div className="space-y-3">
            <p className="text-sm font-medium">Related Projects</p>
            {RELATED_PROJECTS.map((project) => (
              <a
                key={project.name}
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{project.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {project.description}
                  </p>
                </div>
                <ExternalLink className="size-4 text-muted-foreground" />
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
