import React, { useState } from 'react';
import {
  Check,
  Copy,
  Laptop,
  Link2,
  Plus,
  Smartphone,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { DeviceNode, DevicePlatform } from '../types/shan';

export const ConnectedDevicesPage: React.FC = () => {
  const {
    devices,
    registerDevice,
    updateDevice,
    removeDevice,
    settings,
    logActivity,
  } = useShan();

  const [showRegister, setShowRegister] = useState(false);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<DevicePlatform>('windows11');
  const [osVersion, setOsVersion] = useState('Windows 11 Pro');
  const [ipHint, setIpHint] = useState('127.0.0.1:8765');
  const [pairingNode, setPairingNode] = useState<DeviceNode | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    registerDevice({
      name: name.trim(),
      platform,
      osVersion: osVersion.trim() || (platform === 'windows11' ? 'Windows 11' : 'Android 15'),
      agentVersion: platform === 'windows11' ? 'Awaiting Phase 2 Agent' : 'Awaiting Phase 3 APK',
      ipHint: ipHint.trim() || 'Relay Standby',
      capabilities:
        platform === 'windows11'
          ? ['App Launcher', 'Window Control', 'File System', 'Wake Word Audio']
          : ['Push Approvals', 'Mobile Voice', 'Quick Commands'],
      remoteSessionActive: false,
      clipboardSync: false,
      fileAccess: false,
      isSimulated: false,
    });
    setName('');
    setShowRegister(false);
  };

  const handleCopyPairing = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const initiatePairing = (device: DeviceNode) => {
    setPairingNode(device);
    updateDevice(device.id, { status: 'pairing' });
    logActivity(
      'connection',
      'Pairing Token Displayed',
      `Opened pairing instructions for ${device.name} (${device.pairingCode}). Remains disconnected until remote agent responds.`,
      'info'
    );
  };

  const cancelPairing = (device: DeviceNode) => {
    updateDevice(device.id, { status: 'disconnected' });
    setPairingNode(null);
  };

  const windowsDevices = devices.filter((d) => d.platform === 'windows11');
  const androidDevices = devices.filter((d) => d.platform === 'android');

  const renderDeviceCard = (device: DeviceNode) => {
    const Icon = device.platform === 'windows11' ? Laptop : Smartphone;
    return (
      <article key={device.id} className="shan-surface rounded-2xl p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-cyan-300 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-white">{device.name}</h3>
                <div className="text-xs text-slate-400 mt-0.5">
                  <span>{device.osVersion}</span>
                  {device.isSimulated && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="text-amber-300">Simulated Sample</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 shrink-0">
              <WifiOff className="w-3.5 h-3.5" />
              <span>{device.status === 'pairing' ? 'Awaiting Handshake' : 'Disconnected'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
            <div>
              <span className="text-slate-500 block">Endpoint Hint</span>
              <span className="font-mono text-slate-200">{device.ipHint}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Agent Build</span>
              <span className="font-mono text-slate-200">{device.agentVersion}</span>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            <span className="text-slate-500 block mb-1">Capabilities</span>
            <span>{device.capabilities.join(' · ')}</span>
          </div>

          {/* Remote Session Policies */}
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] font-medium text-slate-400">Remote Session Policies</div>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Allow Clipboard Sync (when connected)</span>
              <input
                type="checkbox"
                checked={device.clipboardSync}
                onChange={(e) => updateDevice(device.id, { clipboardSync: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Allow Scoped File Bridge (when connected)</span>
              <input
                type="checkbox"
                checked={device.fileAccess}
                onChange={(e) => updateDevice(device.id, { fileAccess: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => initiatePairing(device)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Pair Device</span>
          </button>
          <button
            type="button"
            onClick={() => removeDevice(device.id)}
            aria-label={`Remove ${device.name}`}
            className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="shan-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Connected Devices & Companion Nodes
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Register Windows 11 and Android devices. Nodes remain explicitly Disconnected until Phase 2/3 agents establish a live WebSocket handshake.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="h-10 px-4 rounded-xl bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Register Device</span>
        </button>
      </section>

      {/* Register Form */}
      {showRegister && (
        <form onSubmit={handleRegister} className="shan-surface-elevated rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">Register New Node</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Device name (e.g. Studio Desktop)"
              className="h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
            <select
              value={platform}
              onChange={(e) => {
                const next = e.target.value as DevicePlatform;
                setPlatform(next);
                setOsVersion(next === 'windows11' ? 'Windows 11 Pro' : 'Android 15');
                setIpHint(next === 'windows11' ? '127.0.0.1:8765' : 'Relay Standby');
              }}
              className="h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
            >
              <option value="windows11">Windows 11 Workstation</option>
              <option value="android">Android Companion</option>
            </select>
            <input
              type="text"
              value={osVersion}
              onChange={(e) => setOsVersion(e.target.value)}
              placeholder="OS Version"
              className="h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white"
            />
            <input
              type="text"
              value={ipHint}
              onChange={(e) => setIpHint(e.target.value)}
              placeholder="Host / Relay Address"
              className="h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRegister(false)}
              className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 cursor-pointer"
            >
              Save Node
            </button>
          </div>
        </form>
      )}

      {/* Pairing Interface Panel */}
      {pairingNode && (
        <section className="shan-surface-elevated rounded-2xl p-6 border-cyan-400/40 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Pairing Interface · {pairingNode.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter this pairing token inside your {pairingNode.platform === 'windows11' ? 'Windows 11 Agent CLI' : 'Android Companion App'} to establish an encrypted link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => cancelPairing(pairingNode)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close Pairing
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#040814] border border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-slate-500">One-Time Pairing Token</div>
                <div className="text-base font-mono font-semibold text-cyan-300 mt-0.5">
                  {pairingNode.pairingCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyPairing(pairingNode.pairingCode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:text-cyan-300 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#040814] border border-slate-800">
              <div className="text-[11px] text-slate-500">Target Relay / WebSocket Bridge</div>
              <div className="text-xs font-mono text-slate-200 mt-1 break-all">
                {pairingNode.platform === 'windows11' ? settings.windowsAgentWsUrl : settings.fastApiBaseUrl}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Windows & Android Sections */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-semibold text-slate-300">
          Windows 11 Computers ({windowsDevices.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {windowsDevices.map(renderDeviceCard)}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-sm font-semibold text-slate-300">
          Android Companion Devices ({androidDevices.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {androidDevices.map(renderDeviceCard)}
        </div>
      </section>
    </div>
  );
};
