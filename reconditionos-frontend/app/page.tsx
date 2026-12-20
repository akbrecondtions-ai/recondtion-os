
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bike, CarFront, CircleDollarSign, Search, Plus, Pencil, Trash2,
  X, Gauge, CalendarDays, UserRound, Package, SlidersHorizontal,
  ImagePlus, LayoutDashboard, Boxes, ReceiptText, Settings2
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type VehicleType = "Bike" | "Scooter" | "EV";

type Vehicle = {
  id: string;
  model: string;
  year: string;
  type: VehicleType;
  engine: string;
  km: string;
  mileage: string;
  purchasePrice: number;
  owner: string;
  photo: string;
  notes: string;
};

type DatabaseVehicle = {
  id: string;
  dealership_id: string;
  model: string;
  year: string | null;
  type: VehicleType;
  engine: string | null;
  km: string | number | null;
  mileage: string | null;
  purchase_price: number | string;
  owner: string | null;
  photo_path: string | null;
  notes: string | null;
};

const formatMoney = (amount: number) =>
  `Rs. ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0
  }).format(amount || 0)}`;

function mapVehicle(row: DatabaseVehicle): Vehicle {
  return {
    id: row.id,
    model: row.model,
    year: row.year ?? "",
    type: row.type,
    engine: row.engine ?? "",
    km: String(row.km ?? ""),
    mileage: row.mileage ?? "",
    purchasePrice: Number(row.purchase_price) || 0,
    owner: row.owner ?? "",
    photo: "",
    notes: row.notes ?? "",
  };
}

export default function InventoryPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dealershipId, setDealershipId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [pageError, setPageError] = useState("");

  const [filter, setFilter] = useState<"All" | VehicleType>("All");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const [form, setForm] = useState({
    model: "",
    year: "",
    type: "Bike" as VehicleType,
    engine: "",
    km: "",
    mileage: "",
    purchasePrice: "",
    owner: "",
    notes: "",
  });

  const fileRef = useRef<HTMLInputElement>(null);

  // Load the signed-in user, dealership membership, and inventory.
  async function loadInventory() {
    setLoading(true);
    setPageError("");
    setConnectionStatus("Connecting...");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const user = userData.user;

      const { data: membership, error: membershipError } = await supabase
        .from("dealership_members")
        .select("dealership_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (membershipError) throw membershipError;

      if (!membership) {
        throw new Error(
          "Your account is not linked to a dealership. Ask your administrator to add you."
        );
      }

      setDealershipId(membership.dealership_id);

      const { data, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("*")
        .eq("dealership_id", membership.dealership_id)
        .order("created_at", { ascending: false });

      if (vehiclesError) throw vehiclesError;

      setVehicles((data ?? []).map((row) => mapVehicle(row as DatabaseVehicle)));
      setConnectionStatus("Supabase connected");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not load inventory.";

      setPageError(message);
      setConnectionStatus("Connection error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleVehicles = useMemo(
    () =>
      vehicles.filter((vehicle) => {
        const matchesType = filter === "All" || vehicle.type === filter;
        const text =
          `${vehicle.model} ${vehicle.owner} ${vehicle.type} ${vehicle.year}`.toLowerCase();

        return matchesType && text.includes(query.toLowerCase());
      }),
    [vehicles, filter, query]
  );

  const totalValue = vehicles.reduce(
    (sum, vehicle) => sum + vehicle.purchasePrice,
    0
  );

  const categoryCount = new Set(vehicles.map((vehicle) => vehicle.type)).size;

  function openAdd() {
    setEditingId(null);
    setPhotoPreview("");
    setForm({
      model: "",
      year: "",
      type: "Bike",
      engine: "",
      km: "",
      mileage: "",
      purchasePrice: "",
      owner: "",
      notes: "",
    });
    setModalOpen(true);
  }

  function openEdit(vehicle: Vehicle) {
    setEditingId(vehicle.id);
    setPhotoPreview("");
    setForm({
      model: vehicle.model,
      year: vehicle.year,
      type: vehicle.type,
      engine: vehicle.engine,
      km: vehicle.km,
      mileage: vehicle.mileage,
      purchasePrice: String(vehicle.purchasePrice),
      owner: vehicle.owner,
      notes: vehicle.notes,
    });
    setModalOpen(true);
  }

  function handlePhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    if (file.size > 1_500_000) {
      alert("Please choose an image smaller than 1.5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function saveVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!dealershipId) {
      alert("Your dealership has not loaded. Please refresh the page.");
      return;
    }

    setSaving(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const payload = {
        model: form.model.trim(),
        year: form.year || null,
        type: form.type,
        engine: form.engine.trim() || null,
        km: form.km.trim() || null,
        mileage: form.mileage.trim() || null,
        purchase_price: Number(form.purchasePrice),
        owner: form.owner.trim() || null,
        notes: form.notes.trim() || null,
      };

      if (editingId) {
        const { data, error } = await supabase
          .from("vehicles")
          .update(payload)
          .eq("id", editingId)
          .eq("dealership_id", dealershipId)
          .select("*")
          .single();

        if (error) throw error;

        setVehicles((current) =>
          current.map((item) =>
            item.id === editingId
              ? mapVehicle(data as DatabaseVehicle)
              : item
          )
        );
      } else {
        const { data, error } = await supabase
          .from("vehicles")
          .insert({
            ...payload,
            dealership_id: dealershipId,
            created_by: userData.user.id,
          })
          .select("*")
          .single();

        if (error) throw error;

        setVehicles((current) => [
          mapVehicle(data as DatabaseVehicle),
          ...current,
        ]);
      }

      setModalOpen(false);
      setPhotoPreview("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save vehicle.";

      alert(`Save failed: ${message}`);
    } finally {
      setSaving(false);
    }
  }

  async function deleteVehicle(vehicle: Vehicle) {
    if (
      !window.confirm(
        `Delete ${vehicle.model} from inventory? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("vehicles")
        .delete()
        .eq("id", vehicle.id)
        .eq("dealership_id", dealershipId);

      if (error) throw error;

      setVehicles((current) =>
        current.filter((item) => item.id !== vehicle.id)
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not delete vehicle.";

      alert(`Delete failed: ${message}`);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">R</div>
          <div>
            <strong>RECONDITION<span>OS</span></strong>
            <small>DEALERSHIP WORKSPACE</small>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        <nav className="side-nav">
          <a className="nav-item active" href="#">
            <LayoutDashboard size={17} /> Overview
          </a>
          <a className="nav-item" href="#inventory">
            <Boxes size={17} /> Inventory
            <span className="nav-count">{vehicles.length}</span>
          </a>
          <a className="nav-item disabled" href="#coming-soon">
            <ReceiptText size={17} /> Expenses <em>soon</em>
          </a>
          <a className="nav-item disabled" href="#coming-soon">
            <CircleDollarSign size={17} /> Sales <em>soon</em>
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="side-label">PREFERENCES</div>
          <a className="nav-item disabled" href="#settings">
            <Settings2 size={17} /> Settings
          </a>
          <div className="workspace-card">
            <div className="workspace-dot" />
            <div>
              <strong>My Dealership</strong>
              <small>Supabase workspace</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> Inventory
          </div>
          <div className="top-right">
            <span className="local-status">
              <i /> {connectionStatus}
            </span>
            <div className="avatar">A</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">STOCK MANAGEMENT</div>
              <h1>Vehicle inventory</h1>
              <p>Manage the vehicles currently in your dealership.</p>
            </div>

            <button
              className="button button-primary"
              onClick={openAdd}
              disabled={loading || !dealershipId}
            >
              <Plus size={17} /> Add vehicle
            </button>
          </section>

          {pageError && (
            <div role="alert" style={{
              padding: "14px",
              marginBottom: "20px",
              border: "1px solid #a94442",
              borderRadius: "8px",
              color: "#ff9999"
            }}>
              {pageError}
              <button
                onClick={loadInventory}
                style={{
                  marginLeft: "12px",
                  padding: "6px 10px",
                  cursor: "pointer"
                }}
              >
                Retry
              </button>
            </div>
          )}

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Vehicles in stock</span>
                <span className="stat-icon orange"><Bike size={17} /></span>
              </div>
              <strong>{vehicles.length}</strong>
              <small>Vehicles currently listed</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Purchase value</span>
                <span className="stat-icon green">
                  <CircleDollarSign size={17} />
                </span>
              </div>
              <strong className="money-stat">{formatMoney(totalValue)}</strong>
              <small>Total recorded buying cost</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Categories</span>
                <span className="stat-icon purple">
                  <CarFront size={17} />
                </span>
              </div>
              <strong>{categoryCount}</strong>
              <small>Bike, scooter and EV</small>
            </div>
          </section>

          <section className="inventory-section" id="inventory">
            <div className="section-heading">
              <div>
                <h2>Your vehicles</h2>
                <p>Keep your stock information up to date.</p>
              </div>
              <div className="result-count">
                {loading ? "Loading..." : `${visibleVehicles.length} results`}
              </div>
            </div>

            <div className="toolbar">
              <div className="filter-tabs">
                {(["All", "Bike", "Scooter", "EV"] as const).map((item) => (
                  <button
                    key={item}
                    className={
                      filter === item ? "filter-tab selected" : "filter-tab"
                    }
                    onClick={() => setFilter(item)}
                  >
                    {item === "All"
                      ? "All vehicles"
                      : item === "EV"
                        ? "Electric"
                        : `${item}s`}
                  </button>
                ))}
              </div>

              <label className="search-box">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search vehicles..."
                />
                <SlidersHorizontal
                  size={15}
                  className="search-filter-icon"
                />
              </label>
            </div>

            {loading ? (
              <div className="empty-state">
                <h3>Loading your dealership inventory...</h3>
              </div>
            ) : visibleVehicles.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><Package size={24} /></div>
                <h3>No vehicles found</h3>
                <p>
                  Try a different search or add a vehicle to your inventory.
                </p>
                <button
                  className="button button-primary"
                  onClick={openAdd}
                >
                  <Plus size={16} /> Add vehicle
                </button>
              </div>
            ) : (
              <div className="vehicle-grid">
                {visibleVehicles.map((vehicle) => (
                  <article className="vehicle-card" key={vehicle.id}>
                    <div className="vehicle-photo">
                      {vehicle.photo ? (
                        <img src={vehicle.photo} alt={vehicle.model} />
                      ) : (
                        <div className="photo-placeholder">
                          <Bike size={42} />
                          <span>VEHICLE PHOTO</span>
                        </div>
                      )}

                      <span className={`type-pill ${vehicle.type.toLowerCase()}`}>
                        {vehicle.type}
                      </span>

                      <button
                        className="photo-edit"
                        title="Edit vehicle"
                        onClick={() => openEdit(vehicle)}
                      >
                        <Pencil size={14} />
                      </button>
                    </div>

                    <div className="vehicle-info">
                      <div className="vehicle-title-row">
                        <div>
                          <h3>{vehicle.model}</h3>
                          <span className="vehicle-year">
                            <CalendarDays size={12} />{" "}
                            {vehicle.year || "Year not set"}
                          </span>
                        </div>
                        <strong className="vehicle-price">
                          {formatMoney(vehicle.purchasePrice)}
                        </strong>
                      </div>

                      <div className="vehicle-specs">
                        <div>
                          <span>ENGINE</span>
                          <strong>{vehicle.engine || "—"}</strong>
                        </div>
                        <div>
                          <span>KM RUN</span>
                          <strong>{vehicle.km ? `${vehicle.km} km` : "—"}</strong>
                        </div>
                        <div>
                          <span>MILEAGE</span>
                          <strong>{vehicle.mileage || "—"}</strong>
                        </div>
                      </div>

                      <div className="vehicle-footer">
                        <span>
                          <UserRound size={13} />
                          {vehicle.owner || "Owner not added"}
                        </span>
                        <div className="card-actions">
                          <button
                            title="Edit"
                            onClick={() => openEdit(vehicle)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => deleteVehicle(vehicle)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className="page-footer">
            RECONDITIONOS <span>•</span> SIMPLE INPUT. POWERFUL OUTPUT.
          </footer>
        </div>
      </main>

      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">INVENTORY DETAILS</div>
                <h2 id="modal-title">
                  {editingId ? "Edit vehicle" : "Add a vehicle"}
                </h2>
                <p>Enter the basic details. You can update them later.</p>
              </div>
              <button
                className="icon-button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveVehicle}>
              <div className="form-grid">
                <label className="form-field span-2">
                  <span>Vehicle name / model <b>*</b></span>
                  <input
                    required
                    value={form.model}
                    onChange={(e) =>
                      setForm({ ...form, model: e.target.value })
                    }
                    placeholder="e.g. Yamaha FZ V3"
                  />
                </label>

                <label className="form-field">
                  <span>Category <b>*</b></span>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value as VehicleType
                      })
                    }
                  >
                    <option>Bike</option>
                    <option>Scooter</option>
                    <option>EV</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Year</span>
                  <input
                    type="number"
                    min="1980"
                    max="2035"
                    value={form.year}
                    onChange={(e) =>
                      setForm({ ...form, year: e.target.value })
                    }
                    placeholder="2022"
                  />
                </label>

                <label className="form-field">
                  <span>CC / power</span>
                  <input
                    value={form.engine}
                    onChange={(e) =>
                      setForm({ ...form, engine: e.target.value })
                    }
                    placeholder="150 CC / 3 kW"
                  />
                </label>

                <label className="form-field">
                  <span>Kilometres run</span>
                  <input
                    value={form.km}
                    onChange={(e) =>
                      setForm({ ...form, km: e.target.value })
                    }
                    placeholder="12,000"
                  />
                </label>

                <label className="form-field">
                  <span>Mileage / range</span>
                  <input
                    value={form.mileage}
                    onChange={(e) =>
                      setForm({ ...form, mileage: e.target.value })
                    }
                    placeholder="45 km/l"
                  />
                </label>

                <label className="form-field">
                  <span>Purchase price (Rs.) <b>*</b></span>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm({ ...form, purchasePrice: e.target.value })
                    }
                    placeholder="180000"
                  />
                </label>

                <label className="form-field span-2">
                  <span>Previous owner</span>
                  <input
                    value={form.owner}
                    onChange={(e) =>
                      setForm({ ...form, owner: e.target.value })
                    }
                    placeholder="e.g. 1st owner"
                  />
                </label>

                <div className="form-field span-2">
                  <span>Vehicle photo</span>
                  <button
                    type="button"
                    className="upload-box"
                    onClick={() =>
                      alert("Cloud photo uploads will be connected in the next step.")
                    }
                  >
                    <ImagePlus size={19} />
                    <span>
                      Photo uploads coming next
                      <small>Supabase Storage will handle vehicle photos.</small>
                    </span>
                  </button>
                </div>

                <label className="form-field span-2">
                  <span>Notes</span>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Condition, repairs needed, document notes..."
                  />
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Save vehicle"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
