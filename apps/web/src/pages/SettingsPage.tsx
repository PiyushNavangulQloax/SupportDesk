import React from "react";
import { Settings, Database, Cpu } from "lucide-react";
import { Card } from "../components/ui/Card";

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6" data-testid="settings-page">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-brand-600" />
          <span>System &amp; Workspace Settings</span>
        </h1>
        <p className="text-sm text-gray-500">
          Global application configuration, rate limit policies, and infrastructural components
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Cpu className="w-5 h-5 text-indigo-600" />
            <span>AI Provider Configuration</span>
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-500 font-medium">Model ID</span>
              <span className="font-mono font-semibold text-gray-900">gemini-3.5-flash-lite</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">Max Output Tokens</span>
              <span className="font-mono font-semibold text-gray-900">1000</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">AI Rate Limiting</span>
              <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                10 req/min per user
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">Guardrails Active</span>
              <span className="font-semibold text-emerald-700">PII Masking &amp; Zod Validation</span>
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Database className="w-5 h-5 text-emerald-600" />
            <span>Database &amp; Distributed Cache</span>
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-gray-500 font-medium">Primary Store</span>
              <span className="font-mono font-semibold text-gray-900">PostgreSQL 16 (Prisma 7)</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">Distributed Cache</span>
              <span className="font-mono font-semibold text-gray-900">Redis 7.2 (ioredis)</span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">Login Rate Limiter</span>
              <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                5 attempts / 15 mins
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-gray-50">
              <span className="text-gray-500 font-medium">Health Check Endpoint</span>
              <span className="font-mono text-brand-600">GET /health</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
