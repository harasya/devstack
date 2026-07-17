import { useState } from "react";
import { useDatabaseStore } from "@/lib/stores/databaseStore";
import { useConfirmStore } from "@/lib/stores/confirmStore";
import * as api from "@/lib/api";
import Icon from "@/components/Common/Icon";

export default function DatabasePage() {
  const dbServers = useDatabaseStore((s) => s.dbServers);
  const dbServersLoading = useDatabaseStore((s) => s.dbServersLoading);
  const selectedDbServer = useDatabaseStore((s) => s.selectedDbServer);
  const setSelectedDbServer = useDatabaseStore((s) => s.setSelectedDbServer);
  const fetchDbServers = useDatabaseStore((s) => s.fetchDbServers);
  const showConfirm = useConfirmStore((s) => s.showConfirm);

  const [selectedDb, setSelectedDb] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [queryResult, setQueryResult] = useState<{ columns: string[]; rows: string[][] } | null>(null);
  const [queryError, setQueryError] = useState("");
  const [querying, setQuerying] = useState(false);
  const [showNewDbInput, setShowNewDbInput] = useState<string | null>(null);
  const [newDbName, setNewDbName] = useState("");

  const server = dbServers.find((s) => s.name === selectedDbServer);
  const db = server?.databases.find((d) => d.name === selectedDb);

  const handleCreateDb = async (serverName: string) => {
    if (!newDbName.trim()) return;
    try {
      await api.createDatabase(serverName, newDbName.trim());
      setShowNewDbInput(null);
      setNewDbName("");
      fetchDbServers();
    } catch (e) {
      alert(`Failed to create database: ${e}`);
    }
  };

  const handleDropDb = (serverName: string, dbName: string) => {
    showConfirm("Drop Database", `This will permanently delete "${dbName}". This action cannot be undone.`, async () => {
      try {
        await api.dropDatabase(serverName, dbName);
        setSelectedDb(null);
        fetchDbServers();
      } catch (e) {
        alert(`Failed to drop database: ${e}`);
      }
    });
  };

  const handleRunQuery = async () => {
    if (!selectedDbServer || !selectedDb || !query.trim()) return;
    setQuerying(true);
    setQueryError("");
    setQueryResult(null);
    try {
      const result = await api.runQuery(selectedDbServer, selectedDb, query);
      setQueryResult(result);
    } catch (e) {
      setQueryError(String(e));
    } finally {
      setQuerying(false);
    }
  };

  if (dbServersLoading) {
    return (
      <div className="loading-state">Loading database servers...</div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-48px)] gap-5">
      {/* DB Server list */}
      <div className="w-[200px] shrink-0 border-r border-border pr-4">
        <h2 className="mb-3 text-sm font-semibold">Servers</h2>
        <div className="flex flex-col gap-1">
          {dbServers.map((s) => (
            <button
              key={s.name}
              onClick={() => { setSelectedDbServer(s.name); setSelectedDb(null); setQueryResult(null); }}
              className={`nav-item ${selectedDbServer === s.name ? "nav-item-active" : ""}`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  s.status === "running" ? "bg-success" : "bg-text-secondary"
                }`}
              />
              <span className="flex-1">{s.name}</span>
              <span className="text-[11px] opacity-70">{s.port}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Databases list */}
      <div className="w-[220px] shrink-0 border-r border-border pr-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Databases</h2>
          {server && server.status === "running" && (
            <button
              onClick={() => setShowNewDbInput(showNewDbInput === server.name ? null : server.name)}
              className="btn"
            >
              + New
            </button>
          )}
        </div>

        {showNewDbInput && (
          <div className="mb-2 flex gap-1">
            <input
              type="text"
              placeholder="db_name"
              value={newDbName}
              onChange={(e) => setNewDbName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateDb(showNewDbInput)}
              className="input flex-1 text-xs"
            />
            <button
              onClick={() => handleCreateDb(showNewDbInput)}
              className="btn btn-primary"
            >
              Add
            </button>
          </div>
        )}

        {!server ? (
          <div className="py-5 text-center text-[13px] text-text-secondary">
            Select a server
          </div>
        ) : server.status === "stopped" ? (
          <div className="py-5 text-center text-[13px] text-warning">
            Server is stopped
          </div>
        ) : server.databases.length === 0 ? (
          <div className="py-5 text-center text-[13px] text-text-secondary">
            No databases
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {server.databases.map((db) => (
              <div
                key={db.name}
                onClick={() => { setSelectedDb(db.name); setQueryResult(null); }}
                className={`nav-item justify-between ${
                  selectedDb === db.name ? "nav-item-active" : ""
                }`}
              >
                <span className="font-medium">{db.name}</span>
                <span className="text-[11px] opacity-60">{db.tables} tbl</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main content area */}
      <div className="flex flex-1 flex-col gap-4">
        {selectedDb && server ? (
          <>
            {/* DB info bar */}
            <div className="card flex items-center justify-between px-4 py-3">
              <div>
                <div className="text-sm font-semibold">{selectedDb}</div>
                <div className="mt-0.5 text-xs text-text-secondary">
                  {server.name} · {db?.size ?? "?"}
                </div>
              </div>
              <button
                onClick={() => handleDropDb(server.name, selectedDb)}
                className="btn btn-danger"
              >
                Drop
              </button>
            </div>

            {/* Query runner */}
            <div className="card overflow-hidden">
              <div className="panel-header">Query Runner</div>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`SELECT * FROM ${db?.tables ? server.databases.find(d => d.name === selectedDb)?.tables + '.. or write your own query' : 'Enter SQL query...'}`}
                rows={4}
                className="box-border w-full resize-y border-none bg-transparent p-3 font-mono text-[13px] text-text outline-none"
              />
              <div className="flex gap-2 border-t border-border px-3 py-2">
                <button
                  onClick={handleRunQuery}
                  disabled={querying}
                  className="btn btn-primary px-4"
                >
                  {querying ? "Running..." : <><Icon name="play" size={14} /> Run</>}
                </button>
                <button
                  onClick={() => { setQuery(""); setQueryResult(null); setQueryError(""); }}
                  className="btn"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Results */}
            {queryError && (
              <div className="rounded-lg border border-error/50 bg-error/5 px-4 py-3 font-mono text-[13px] text-error">
                {queryError}
              </div>
            )}
            {queryResult && (
              <div className="card flex-1 overflow-auto">
                <div className="panel-header">
                  Results ({queryResult.rows.length} rows)
                </div>
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-border">
                      {queryResult.columns.map((col) => (
                        <th
                          key={col}
                          className="border-r border-border px-3 py-2 text-left text-xs font-semibold text-text-secondary"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queryResult.rows.map((row, i) => (
                      <tr key={i} className="border-b border-border transition-colors hover:bg-hover/50">
                        {row.map((cell, j) => (
                          <td
                            key={j}
                            className={`px-3 py-1.5 font-mono text-[13px] ${
                              j < row.length - 1 ? "border-r border-border" : ""
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {queryResult.rows.length === 0 && (
                      <tr>
                        <td colSpan={queryResult.columns.length} className="p-4 text-center text-[13px] text-text-secondary">
                          Query executed successfully. No rows returned.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tables quick view */}
            {!queryResult && !queryError && db && db.tables > 0 && (
              <div className="card flex-1">
                <div className="panel-header">
                  Tables ({db.tables})
                </div>
                <div className="p-4 text-center text-[13px] text-text-secondary">
                  {db.tables} table{db.tables > 1 ? "s" : ""} in {selectedDb}
                  <div className="mt-2 text-xs">
                    Use the query runner above to browse data.
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state h-full">
            Select a server and database to manage
          </div>
        )}
      </div>
    </div>
  );
}
