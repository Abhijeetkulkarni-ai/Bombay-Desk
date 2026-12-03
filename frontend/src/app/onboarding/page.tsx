"use client";

import {
  FormEvent,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import {
  submitOnboarding,
  type OnboardingPayload,
} from "../../lib/api/onboarding";

const STEPS = [
  "Restaurant",
  "Location",
  "Business",
  "Tables",
  "Menu",
  "Complete",
];

type TableItem = {
  name: string;
  capacity: number;
  section: string;
};

type MenuItem = {
  name: string;
  category: string;
  description: string;
  price: number;
  tax: number;
  type: string;
  available: boolean;
};

type StaffItem = {
  name: string;
  role: string;
  email: string;
  phone: string;
};

export default function OnboardingPage() {
  const router = useRouter();

  const [step, setStep] =
    useState(0);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  /*
   * ---------------------------------------------------------
   * Restaurant
   * ---------------------------------------------------------
   */

  const [
    restaurantName,
    setRestaurantName,
  ] = useState("");

  const [
    restaurantType,
    setRestaurantType,
  ] = useState("Restaurant");

  const [
    restaurantPhone,
    setRestaurantPhone,
  ] = useState("");

  const [
    restaurantEmail,
    setRestaurantEmail,
  ] = useState("");

  /*
   * ---------------------------------------------------------
   * Location
   * ---------------------------------------------------------
   */

  const [
    address,
    setAddress,
  ] = useState("");

  const [
    city,
    setCity,
  ] = useState("");

  const [
    stateName,
    setStateName,
  ] = useState("");

  const [
    pincode,
    setPincode,
  ] = useState("");

  const [
    country,
    setCountry,
  ] = useState("India");

  /*
   * ---------------------------------------------------------
   * Business
   * ---------------------------------------------------------
   */

  const [
    gstEnabled,
    setGstEnabled,
  ] = useState(false);

  const [
    gstNumber,
    setGstNumber,
  ] = useState("");

  const [
    currency,
    setCurrency,
  ] = useState("INR");

  const [
    timezone,
    setTimezone,
  ] = useState(
    "Asia/Kolkata",
  );

  /*
   * ---------------------------------------------------------
   * Tables
   * ---------------------------------------------------------
   */

  const [tables, setTables] =
    useState<TableItem[]>([
      {
        name: "Table 1",
        capacity: 2,
        section: "Main",
      },
      {
        name: "Table 2",
        capacity: 4,
        section: "Main",
      },
    ]);

  /*
   * ---------------------------------------------------------
   * Menu
   * ---------------------------------------------------------
   */

  const [menuItems, setMenuItems] =
    useState<MenuItem[]>([]);

  /*
   * ---------------------------------------------------------
   * Staff
   * ---------------------------------------------------------
   */

  const [staff, setStaff] =
    useState<StaffItem[]>([]);

  /*
   * ---------------------------------------------------------
   * Helpers
   * ---------------------------------------------------------
   */

  function nextStep() {
    setError("");

    if (step === 0) {
      if (!restaurantName.trim()) {
        setError(
          "Please enter your restaurant name.",
        );
        return;
      }
    }

    if (step === 1) {
      if (!city.trim()) {
        setError(
          "Please enter your city.",
        );
        return;
      }
    }

    if (step < STEPS.length - 1) {
      setStep(
        (current) =>
          current + 1,
      );
    }
  }

  function previousStep() {
    setError("");

    if (step > 0) {
      setStep(
        (current) =>
          current - 1,
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * Tables
   * ---------------------------------------------------------
   */

  function addTable() {
    setTables((current) => [
      ...current,
      {
        name: `Table ${
          current.length + 1
        }`,
        capacity: 4,
        section: "Main",
      },
    ]);
  }

  function removeTable(
    index: number,
  ) {
    setTables((current) =>
      current.filter(
        (_, i) => i !== index,
      ),
    );
  }

  function updateTable(
    index: number,
    field: keyof TableItem,
    value: string | number,
  ) {
    setTables((current) =>
      current.map(
        (table, i) =>
          i === index
            ? {
                ...table,
                [field]: value,
              }
            : table,
      ),
    );
  }

  /*
   * ---------------------------------------------------------
   * Menu
   * ---------------------------------------------------------
   */

  function addMenuItem() {
    setMenuItems((current) => [
      ...current,
      {
        name: "",
        category: "Main Course",
        description: "",
        price: 0,
        tax: 5,
        type: "veg",
        available: true,
      },
    ]);
  }

  function removeMenuItem(
    index: number,
  ) {
    setMenuItems((current) =>
      current.filter(
        (_, i) => i !== index,
      ),
    );
  }

  function updateMenuItem(
    index: number,
    field: keyof MenuItem,
    value:
      | string
      | number
      | boolean,
  ) {
    setMenuItems((current) =>
      current.map(
        (item, i) =>
          i === index
            ? {
                ...item,
                [field]: value,
              }
            : item,
      ),
    );
  }

  /*
   * ---------------------------------------------------------
   * Staff
   * ---------------------------------------------------------
   */

  function addStaff() {
    setStaff((current) => [
      ...current,
      {
        name: "",
        role: "Waiter",
        email: "",
        phone: "",
      },
    ]);
  }

  function removeStaff(
    index: number,
  ) {
    setStaff((current) =>
      current.filter(
        (_, i) => i !== index,
      ),
    );
  }

  function updateStaff(
    index: number,
    field: keyof StaffItem,
    value: string,
  ) {
    setStaff((current) =>
      current.map(
        (member, i) =>
          i === index
            ? {
                ...member,
                [field]: value,
              }
            : member,
      ),
    );
  }

  /*
   * ---------------------------------------------------------
   * Submit onboarding
   * ---------------------------------------------------------
   */

  async function handleComplete(
    event?: FormEvent,
  ) {
    event?.preventDefault();

    try {
      setLoading(true);
      setError("");

      const payload: OnboardingPayload =
        {
          restaurant: {
            name:
              restaurantName.trim(),

            type:
              restaurantType.trim() ||
              "Restaurant",

            phone:
              restaurantPhone.trim(),

            email:
              restaurantEmail.trim(),
          },

          location: {
            address:
              address.trim(),

            city:
              city.trim(),

            state:
              stateName.trim(),

            pincode:
              pincode.trim(),

            country:
              country.trim() ||
              "India",
          },

          business: {
            gstEnabled,

            gstNumber:
              gstNumber.trim(),

            currency,

            timezone,
          },

          tables,

          menuItems:
            menuItems.filter(
              (item) =>
                item.name.trim() !== "",
            ),

          staff:
            staff.filter(
              (member) =>
                member.name.trim() !== "",
            ),
        };

      console.log(
        "📤 Sending onboarding:",
        payload,
      );

      const result =
        await submitOnboarding(
          payload,
        );

      console.log(
        "✅ Onboarding completed:",
        result,
      );

      /*
       * Backend successfully created
       * the restaurant.
       */

      router.replace(
        "/dashboard",
      );

      router.refresh();
    } catch (err) {
      console.error(
        "❌ Onboarding failed:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete onboarding.",
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * ---------------------------------------------------------
   * UI
   * ---------------------------------------------------------
   */

  return (
    <main className="onboarding-shell">
      <div className="onboarding-grid">
        {/* -------------------------------------------------
            Brand / offer panel
        -------------------------------------------------- */}
        <aside className="brand-panel">
          <div className="brand-panel-inner">
            <div className="brand-top">
              <div className="brand-lockup">
                <div className="brand-mark">✦</div>
                <div>
                  <div className="brand-name">BOMBAY DESK</div>
                  <div className="brand-subtitle">
                    RESTAURANT MANAGEMENT PLATFORM
                  </div>
                </div>
              </div>

              <div className="founder-badge">
                <span className="founder-dot" />
                FOUNDING 50 · LIMITED LAUNCH
              </div>
            </div>

            <div className="brand-copy">
              <p className="eyebrow eyebrow-light">
                Welcome to Bombay Desk
              </p>

              <h2>
                Your restaurant,
                <br />
                <em>without the chaos.</em>
              </h2>

              <p>
                Set up your restaurant once and bring billing,
                tables, menu, kitchen and daily operations into
                one simple workspace.
              </p>
            </div>

            <div className="founder-offer">
              <div className="offer-label">
                <span className="offer-pill">50</span>
                FIRST 50 FOUNDERS
              </div>

              <h3>
                Your first 12 months
                <br />
                are completely free.
              </h3>

              <p>
                Join the founding launch and get your Bombay Desk
                workspace ready for service.
              </p>

              <div className="offer-rule" />

              <div className="offer-foot">
                <span>FOUNDING OFFER</span>
                <strong>12 MONTHS FREE</strong>
              </div>
            </div>

            <div className="brand-points">
              <span><b>✓</b> Full restaurant setup</span>
              <span><b>✓</b> POS-ready workspace</span>
              <span><b>✓</b> Built for everyday service</span>
            </div>

            <div className="brand-footer">
              <span>© Bombay Desk</span>
              <span>Restaurant management, simplified.</span>
            </div>
          </div>
        </aside>

        {/* -------------------------------------------------
            Form panel
        -------------------------------------------------- */}
        <section className="form-panel">
          <div className="form-panel-inner">
            <header className="mobile-brand">
              <div className="brand-lockup">
                <div className="brand-mark brand-mark-dark">✦</div>
                <div>
                  <div className="brand-name brand-name-dark">BOMBAY DESK</div>
                  <div className="brand-subtitle">
                    RESTAURANT MANAGEMENT PLATFORM
                  </div>
                </div>
              </div>

              <div className="mobile-offer">
                FIRST 50 FOUNDERS · 12 MONTHS FREE
              </div>
            </header>

            <div className="form-topbar">
              <div>
                <p className="eyebrow">Restaurant setup</p>
                <div className="step-counter">
                  Step {step + 1} <span>/</span> {STEPS.length}
                </div>
              </div>

              <div className="save-note">
                <span className="save-dot" />
                Your progress is saved as you continue
              </div>
            </div>

            {/* Progress */}
            <div className="progress-wrap">
              <div className="progress-line">
                <div
                  className="progress-line-fill"
                  style={{
                    width: `${((step + 1) / STEPS.length) * 100}%`,
                  }}
                />
              </div>

              <div className="progress-steps">
                {STEPS.map((label, index) => {
                  const active = index === step;
                  const complete = index < step;

                  return (
                    <div
                      key={label}
                      className={`progress-step ${
                        active ? "is-active" : ""
                      } ${complete ? "is-complete" : ""}`}
                    >
                      <div className="progress-icon">
                        {complete ? "✓" : index + 1}
                      </div>
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="content-card">
              {error && (
                <div className="error-banner" role="alert">
                  <span className="error-icon">!</span>
                  <div>
                    <strong>Something needs your attention</strong>
                    <p>{error}</p>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 1 — Restaurant
              -------------------------------------------------- */}
              {step === 0 && (
                <div className="step-content">
                  <StepIntro
                    number="01"
                    title="Tell us about your restaurant."
                    description="Start with the basics. You can update these details later from your restaurant settings."
                  />

                  <div className="form-section">
                    <div className="section-heading">
                      <span className="section-kicker">YOUR RESTAURANT</span>
                      <span className="required-note">* Required</span>
                    </div>

                    <div className="field-stack">
                      <Field label="Restaurant name" required>
                        <input
                          value={restaurantName}
                          onChange={(e) => setRestaurantName(e.target.value)}
                          placeholder="e.g. Bombay Bistro"
                          className="input"
                          autoFocus
                        />
                      </Field>

                      <Field label="Restaurant type">
                        <select
                          value={restaurantType}
                          onChange={(e) => setRestaurantType(e.target.value)}
                          className="input"
                        >
                          <option>Restaurant</option>
                          <option>Cafe</option>
                          <option>Bar</option>
                          <option>Cloud Kitchen</option>
                          <option>Bakery</option>
                          <option>QSR</option>
                          <option>Other</option>
                        </select>
                      </Field>

                      <div className="field-grid">
                        <Field label="Phone">
                          <input
                            value={restaurantPhone}
                            onChange={(e) => setRestaurantPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="input"
                          />
                        </Field>

                        <Field label="Business email">
                          <input
                            type="email"
                            value={restaurantEmail}
                            onChange={(e) => setRestaurantEmail(e.target.value)}
                            placeholder="hello@restaurant.com"
                            className="input"
                          />
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 2 — Location
              -------------------------------------------------- */}
              {step === 1 && (
                <div className="step-content">
                  <StepIntro
                    number="02"
                    title="Where are you located?"
                    description="Add your primary restaurant location so your workspace is set up correctly."
                  />

                  <div className="form-section">
                    <div className="section-heading">
                      <span className="section-kicker">PRIMARY LOCATION</span>
                      <span className="required-note">* Required</span>
                    </div>

                    <div className="field-stack">
                      <Field label="Address">
                        <textarea
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Full restaurant address"
                          rows={3}
                          className="input resize-none"
                          autoFocus
                        />
                      </Field>

                      <div className="field-grid">
                        <Field label="City" required>
                          <input
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Mumbai"
                            className="input"
                          />
                        </Field>

                        <Field label="State">
                          <input
                            value={stateName}
                            onChange={(e) => setStateName(e.target.value)}
                            placeholder="Maharashtra"
                            className="input"
                          />
                        </Field>

                        <Field label="Pincode">
                          <input
                            value={pincode}
                            onChange={(e) => setPincode(e.target.value)}
                            placeholder="400001"
                            className="input"
                          />
                        </Field>

                        <Field label="Country">
                          <input
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="input"
                          />
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 3 — Business
              -------------------------------------------------- */}
              {step === 2 && (
                <div className="step-content">
                  <StepIntro
                    number="03"
                    title="Set your business preferences."
                    description="Choose the currency, timezone and tax settings your POS will use."
                  />

                  <div className="form-section">
                    <div className="section-heading">
                      <span className="section-kicker">BUSINESS SETTINGS</span>
                      <span className="section-meta">You can change these later</span>
                    </div>

                    <div className="field-stack">
                      <div className="field-grid">
                        <Field label="Currency">
                          <select
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="input"
                            autoFocus
                          >
                            <option value="INR">INR — Indian Rupee</option>
                            <option value="USD">USD — US Dollar</option>
                            <option value="GBP">GBP — British Pound</option>
                            <option value="AED">AED — UAE Dirham</option>
                          </select>
                        </Field>

                        <Field label="Timezone">
                          <select
                            value={timezone}
                            onChange={(e) => setTimezone(e.target.value)}
                            className="input"
                          >
                            <option value="Asia/Kolkata">Asia/Kolkata</option>
                            <option value="Asia/Dubai">Asia/Dubai</option>
                            <option value="Asia/Singapore">Asia/Singapore</option>
                            <option value="Europe/London">Europe/London</option>
                          </select>
                        </Field>
                      </div>

                      <div className={`gst-card ${gstEnabled ? "is-enabled" : ""}`}>
                        <label className="gst-toggle-row">
                          <span className="custom-checkbox">
                            <input
                              type="checkbox"
                              checked={gstEnabled}
                              onChange={(e) => setGstEnabled(e.target.checked)}
                            />
                            <span className="checkbox-box">✓</span>
                          </span>

                          <span className="gst-copy">
                            <strong>GST registered</strong>
                            <small>Add GST information for your restaurant.</small>
                          </span>

                          <span className="gst-arrow">→</span>
                        </label>

                        {gstEnabled && (
                          <div className="gst-field">
                            <Field label="GST number">
                              <input
                                value={gstNumber}
                                onChange={(e) => setGstNumber(e.target.value)}
                                placeholder="22AAAAA0000A1Z5"
                                className="input"
                              />
                            </Field>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 4 — Tables
              -------------------------------------------------- */}
              {step === 3 && (
                <div className="step-content">
                  <StepIntro
                    number="04"
                    title="Set up your tables."
                    description="Create the floor layout you use today. You can add, edit or remove tables anytime."
                    action={
                      <button
                        type="button"
                        onClick={addTable}
                        className="secondary-action"
                      >
                        <span>+</span> Add table
                      </button>
                    }
                  />

                  <div className="form-section">
                    <div className="section-heading">
                      <span className="section-kicker">FLOOR PLAN</span>
                      <span className="section-meta">
                        {tables.length} {tables.length === 1 ? "table" : "tables"} configured
                      </span>
                    </div>

                    <div className="table-list">
                      {tables.map((table, index) => (
                        <div key={index} className="table-row">
                          <div className="row-number">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className="table-fields">
                            <Field label="Table name">
                              <input
                                value={table.name}
                                onChange={(e) =>
                                  updateTable(index, "name", e.target.value)
                                }
                                placeholder="Table name"
                                className="input"
                                autoFocus={index === 0}
                              />
                            </Field>

                            <Field label="Capacity">
                              <input
                                type="number"
                                min={1}
                                value={table.capacity}
                                onChange={(e) =>
                                  updateTable(
                                    index,
                                    "capacity",
                                    Number(e.target.value),
                                  )
                                }
                                className="input"
                              />
                            </Field>

                            <Field label="Section">
                              <input
                                value={table.section}
                                onChange={(e) =>
                                  updateTable(index, "section", e.target.value)
                                }
                                placeholder="Main"
                                className="input"
                              />
                            </Field>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeTable(index)}
                            className="icon-remove"
                            aria-label={`Remove ${table.name}`}
                            title="Remove table"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      {tables.length === 0 && (
                        <div className="empty-state">
                          <div className="empty-icon">⌑</div>
                          <strong>No tables added yet.</strong>
                          <span>Add your first table to build your floor.</span>
                          <button
                            type="button"
                            onClick={addTable}
                            className="text-action"
                          >
                            + Add a table
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 5 — Menu
              -------------------------------------------------- */}
              {step === 4 && (
                <div className="step-content">
                  <StepIntro
                    number="05"
                    title="Add your menu."
                    description="Add the items you want ready for your first orders. You can skip this and build your menu later."
                    action={
                      <button
                        type="button"
                        onClick={addMenuItem}
                        className="secondary-action"
                      >
                        <span>+</span> Add item
                      </button>
                    }
                  />

                  <div className="form-section">
                    <div className="section-heading">
                      <span className="section-kicker">MENU ITEMS</span>
                      <span className="section-meta">
                        {menuItems.length} {menuItems.length === 1 ? "item" : "items"} added
                      </span>
                    </div>

                    <div className="menu-list">
                      {menuItems.map((item, index) => (
                        <div key={index} className="menu-card">
                          <div className="menu-card-top">
                            <div className="row-number">
                              {String(index + 1).padStart(2, "0")}
                            </div>
                            <div>
                              <strong>Menu item {index + 1}</strong>
                              <span>Pricing & availability</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeMenuItem(index)}
                              className="remove-link"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="menu-fields">
                            <Field label="Item name">
                              <input
                                value={item.name}
                                onChange={(e) =>
                                  updateMenuItem(index, "name", e.target.value)
                                }
                                placeholder="Butter Chicken"
                                className="input"
                                autoFocus={index === 0}
                              />
                            </Field>

                            <Field label="Category">
                              <input
                                value={item.category}
                                onChange={(e) =>
                                  updateMenuItem(index, "category", e.target.value)
                                }
                                placeholder="Main Course"
                                className="input"
                              />
                            </Field>

                            <Field label="Price">
                              <input
                                type="number"
                                min={0}
                                value={item.price}
                                onChange={(e) =>
                                  updateMenuItem(
                                    index,
                                    "price",
                                    Number(e.target.value),
                                  )
                                }
                                className="input"
                              />
                            </Field>

                            <Field label="Tax %">
                              <input
                                type="number"
                                min={0}
                                value={item.tax}
                                onChange={(e) =>
                                  updateMenuItem(
                                    index,
                                    "tax",
                                    Number(e.target.value),
                                  )
                                }
                                className="input"
                              />
                            </Field>

                            <Field label="Type">
                              <select
                                value={item.type}
                                onChange={(e) =>
                                  updateMenuItem(index, "type", e.target.value)
                                }
                                className="input"
                              >
                                <option value="veg">Vegetarian</option>
                                <option value="non-veg">Non-vegetarian</option>
                                <option value="egg">Egg</option>
                              </select>
                            </Field>

                            <Field label="Description">
                              <input
                                value={item.description}
                                onChange={(e) =>
                                  updateMenuItem(
                                    index,
                                    "description",
                                    e.target.value,
                                  )
                                }
                                placeholder="Short description"
                                className="input"
                              />
                            </Field>
                          </div>

                          <label className="availability-toggle">
                            <span className="custom-checkbox">
                              <input
                                type="checkbox"
                                checked={item.available}
                                onChange={(e) =>
                                  updateMenuItem(
                                    index,
                                    "available",
                                    e.target.checked,
                                  )
                                }
                              />
                              <span className="checkbox-box">✓</span>
                            </span>
                            <span>
                              <strong>Available for orders</strong>
                              <small>Customers can order this item.</small>
                            </span>
                          </label>
                        </div>
                      ))}

                      {menuItems.length === 0 && (
                        <div className="empty-state menu-empty">
                          <div className="empty-icon">✦</div>
                          <strong>Your menu is empty for now.</strong>
                          <span>You can add items now or build your menu after setup.</span>
                          <button
                            type="button"
                            onClick={addMenuItem}
                            className="text-action"
                          >
                            + Add your first item
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------
                  STEP 6 — Complete / review
              -------------------------------------------------- */}
              {step === 5 && (
                <div className="completion-content">
                  <div className="completion-icon">
                    <span>✓</span>
                  </div>

                  <p className="eyebrow">One last look</p>

                  <h1>
                    Your restaurant is
                    <br />
                    <em>ready for Bombay Desk.</em>
                  </h1>

                  <p className="completion-copy">
                    Review the details below. When you create the restaurant,
                    we'll send the complete setup to your existing onboarding
                    backend and open your POS workspace.
                  </p>

                  <div className="founder-banner">
                    <div className="founder-banner-icon">50</div>
                    <div>
                      <span>FOUNDING 50 · LIMITED LAUNCH</span>
                      <strong>First 50 founders get 12 months free.</strong>
                    </div>
                    <div className="founder-banner-arrow">→</div>
                  </div>

                  <div className="summary-grid">
                    <Summary
                      label="Restaurant"
                      value={restaurantName || "Not provided"}
                    />

                    <Summary
                      label="Location"
                      value={city || "Not provided"}
                    />

                    <Summary
                      label="Tables"
                      value={`${tables.length} tables`}
                    />

                    <Summary
                      label="Menu"
                      value={`${menuItems.length} items`}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleComplete()}
                    className="primary-action primary-action-large"
                  >
                    {loading ? (
                      <>
                        <span className="spinner" />
                        Creating your restaurant...
                      </>
                    ) : (
                      <>
                        Create restaurant & open POS
                        <span>→</span>
                      </>
                    )}
                  </button>

                  <p className="secure-note">
                    Your restaurant details will be submitted securely to Bombay Desk.
                  </p>
                </div>
              )}
            </div>

            {/* Footer navigation */}
            <footer className="form-navigation">
              <button
                type="button"
                onClick={previousStep}
                disabled={step === 0 || loading}
                className="back-action"
              >
                <span>←</span>
                Back
              </button>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={loading}
                  className="primary-action"
                >
                  {step === 4 ? "Review setup" : "Continue"}
                  <span>→</span>
                </button>
              ) : (
                <div className="nav-complete">
                  <span>Setup complete</span>
                </div>
              )}
            </footer>
          </div>
        </section>
      </div>

      <style jsx global>{`
        :root {
          --bd-green: #064638;
          --bd-green-deep: #04382d;
          --bd-green-soft: #dcecc0;
          --bd-lime: #d8ef8d;
          --bd-cream: #f6f5ef;
          --bd-paper: #fffefa;
          --bd-ink: #123f35;
          --bd-muted: #74837d;
          --bd-line: #e2e7df;
          --bd-danger: #a74337;
        }

        * {
          box-sizing: border-box;
        }

        .onboarding-shell {
          min-height: 100vh;
          background:
            radial-gradient(circle at 85% 10%, rgba(216, 239, 141, 0.24), transparent 24rem),
            var(--bd-cream);
          color: var(--bd-ink);
          font-family:
            Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .onboarding-grid {
          min-height: 100vh;
          display: grid;
          grid-template-columns: minmax(320px, 34%) 1fr;
        }

        .brand-panel {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 12% 15%, rgba(216, 239, 141, 0.11), transparent 18rem),
            linear-gradient(155deg, #064b3b 0%, #043d31 54%, #06382d 100%);
          color: #f8faf3;
        }

        .brand-panel::before {
          content: "";
          position: absolute;
          width: 30rem;
          height: 30rem;
          right: -17rem;
          bottom: -13rem;
          border-radius: 50%;
          border: 1px solid rgba(216, 239, 141, 0.16);
          box-shadow:
            0 0 0 5rem rgba(216, 239, 141, 0.035),
            0 0 0 10rem rgba(216, 239, 141, 0.025);
        }

        .brand-panel::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 35%;
          opacity: 0.22;
          background-image:
            linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px);
          background-size: 34px 34px;
          mask-image: linear-gradient(to top, black, transparent);
          pointer-events: none;
        }

        .brand-panel-inner {
          position: relative;
          z-index: 1;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 42px clamp(30px, 4vw, 64px);
        }

        .brand-lockup {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .brand-mark {
          width: 42px;
          height: 42px;
          flex: 0 0 42px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: var(--bd-lime);
          color: var(--bd-green);
          font-size: 18px;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
        }

        .brand-name {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 19px;
          font-weight: 700;
          letter-spacing: 0.025em;
          line-height: 1;
        }

        .brand-name-dark {
          color: var(--bd-green);
        }

        .brand-subtitle {
          margin-top: 5px;
          color: rgba(240, 247, 236, 0.54);
          font-size: 8px;
          letter-spacing: 0.18em;
          font-weight: 700;
        }

        .brand-top {
          display: flex;
          flex-direction: column;
          gap: 38px;
        }

        .founder-badge {
          width: fit-content;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid rgba(216, 239, 141, 0.28);
          background: rgba(216, 239, 141, 0.08);
          color: #d7eaa9;
          border-radius: 999px;
          padding: 9px 12px;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.15em;
        }

        .founder-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--bd-lime);
          box-shadow: 0 0 0 4px rgba(216, 239, 141, 0.08);
        }

        .brand-copy {
          margin-top: auto;
          padding: 64px 0 28px;
          max-width: 430px;
        }

        .eyebrow {
          margin: 0;
          color: #668173;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.24em;
          text-transform: uppercase;
        }

        .eyebrow-light {
          color: #bdd09a;
        }

        .brand-copy h2 {
          margin: 14px 0 20px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(42px, 4vw, 64px);
          line-height: 0.96;
          letter-spacing: -0.045em;
          font-weight: 500;
        }

        .brand-copy h2 em {
          color: var(--bd-lime);
          font-weight: 400;
        }

        .brand-copy > p:last-child {
          max-width: 390px;
          margin: 0;
          color: rgba(239, 247, 239, 0.68);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 16px;
          line-height: 1.7;
        }

        .founder-offer {
          border: 1px solid rgba(255, 255, 255, 0.13);
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.065);
          padding: 21px;
          backdrop-filter: blur(12px);
        }

        .offer-label {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #c5d9a1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.17em;
        }

        .offer-pill {
          display: grid;
          place-items: center;
          width: 25px;
          height: 25px;
          border-radius: 999px;
          background: var(--bd-lime);
          color: var(--bd-green);
          letter-spacing: 0;
          font-size: 10px;
        }

        .founder-offer h3 {
          margin: 17px 0 8px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 25px;
          line-height: 1.12;
          font-weight: 500;
        }

        .founder-offer p {
          margin: 0;
          color: rgba(239, 247, 239, 0.55);
          font-size: 12px;
          line-height: 1.6;
        }

        .offer-rule {
          height: 1px;
          margin: 19px 0 13px;
          background: rgba(255, 255, 255, 0.12);
        }

        .offer-foot {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: rgba(239, 247, 239, 0.48);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 0.13em;
        }

        .offer-foot strong {
          color: #d7eaa9;
        }

        .brand-points {
          display: flex;
          flex-wrap: wrap;
          gap: 13px 20px;
          margin-top: 18px;
          color: rgba(239, 247, 239, 0.52);
          font-size: 9px;
        }

        .brand-points b {
          color: var(--bd-lime);
          margin-right: 4px;
        }

        .brand-footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 28px;
          padding-top: 17px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
          color: rgba(239, 247, 239, 0.35);
          font-size: 9px;
        }

        .form-panel {
          min-width: 0;
          background: rgba(255, 254, 250, 0.82);
        }

        .form-panel-inner {
          width: min(100%, 900px);
          min-height: 100vh;
          margin: 0 auto;
          padding: 42px clamp(28px, 5vw, 82px) 32px;
          display: flex;
          flex-direction: column;
        }

        .mobile-brand {
          display: none;
        }

        .form-topbar {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 24px;
        }

        .step-counter {
          margin-top: 7px;
          color: var(--bd-green);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 17px;
          font-weight: 600;
        }

        .step-counter span {
          color: #a6b1ac;
          padding: 0 4px;
        }

        .save-note {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 6px;
          color: #8a9690;
          font-size: 10px;
        }

        .save-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #9dbb65;
        }

        .progress-wrap {
          margin: 32px 0 42px;
        }

        .progress-line {
          height: 3px;
          overflow: hidden;
          border-radius: 999px;
          background: #e6e9e2;
        }

        .progress-line-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--bd-green);
          transition: width 350ms ease;
        }

        .progress-steps {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 12px;
          margin-top: 13px;
        }

        .progress-step {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 7px;
          color: #a3aca7;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }

        .progress-step.is-active,
        .progress-step.is-complete {
          color: var(--bd-green);
        }

        .progress-icon {
          width: 21px;
          height: 21px;
          flex: 0 0 21px;
          display: grid;
          place-items: center;
          border: 1px solid #d9ded7;
          border-radius: 50%;
          background: #fbfcf8;
          color: #9da8a2;
          font-size: 8px;
        }

        .progress-step.is-active .progress-icon {
          border-color: var(--bd-green);
          background: var(--bd-green);
          color: white;
          box-shadow: 0 0 0 4px rgba(6, 70, 56, 0.08);
        }

        .progress-step.is-complete .progress-icon {
          border-color: #cce29a;
          background: var(--bd-lime);
          color: var(--bd-green);
        }

        .content-card {
          flex: 1;
          border: 1px solid var(--bd-line);
          border-radius: 28px;
          background: rgba(255, 255, 252, 0.86);
          box-shadow:
            0 20px 55px rgba(17, 48, 39, 0.055),
            0 2px 5px rgba(17, 48, 39, 0.025);
          padding: clamp(28px, 4vw, 52px);
        }

        .error-banner {
          display: flex;
          gap: 12px;
          margin-bottom: 28px;
          padding: 13px 15px;
          border: 1px solid #edcfca;
          border-radius: 14px;
          background: #fff6f4;
          color: var(--bd-danger);
          font-size: 12px;
        }

        .error-banner strong {
          display: block;
          margin-bottom: 2px;
        }

        .error-banner p {
          margin: 0;
          line-height: 1.5;
        }

        .error-icon {
          width: 22px;
          height: 22px;
          flex: 0 0 22px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #f3d8d3;
          font-weight: 800;
        }

        .step-content {
          animation: stepIn 260ms ease both;
        }

        @keyframes stepIn {
          from {
            opacity: 0;
            transform: translateY(7px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .step-intro {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 24px;
          padding-bottom: 30px;
          border-bottom: 1px solid var(--bd-line);
        }

        .step-intro-copy {
          display: flex;
          gap: 18px;
        }

        .step-number {
          color: #a2b69a;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.1em;
          padding-top: 7px;
        }

        .step-intro h1 {
          margin: 0;
          color: var(--bd-green);
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(32px, 3.6vw, 48px);
          line-height: 1.02;
          letter-spacing: -0.04em;
          font-weight: 500;
        }

        .step-intro p {
          max-width: 600px;
          margin: 12px 0 0;
          color: var(--bd-muted);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 14px;
          line-height: 1.65;
        }

        .secondary-action {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid #d5ddd3;
          border-radius: 999px;
          background: white;
          color: var(--bd-green);
          padding: 10px 14px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: 150ms ease;
        }

        .secondary-action:hover {
          border-color: #b5c4b3;
          background: #f7f9f2;
          transform: translateY(-1px);
        }

        .secondary-action span {
          font-size: 16px;
          line-height: 1;
        }

        .form-section {
          padding-top: 30px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 19px;
        }

        .section-kicker {
          color: #7b8c83;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.19em;
        }

        .required-note,
        .section-meta {
          color: #a0aaa5;
          font-size: 9px;
        }

        .required-note::first-letter {
          color: #b14e45;
        }

        .field-stack {
          display: flex;
          flex-direction: column;
          gap: 19px;
        }

        .field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 19px;
        }

        .input {
          width: 100%;
          min-height: 48px;
          border: 1px solid #dfe5de;
          border-radius: 13px;
          background: #fff;
          color: var(--bd-ink);
          padding: 12px 14px;
          font-size: 13px;
          outline: none;
          transition:
            border-color 160ms ease,
            box-shadow 160ms ease,
            background 160ms ease;
        }

        .input:hover {
          border-color: #cbd6cd;
        }

        .input:focus {
          border-color: #527c6d;
          background: #fffefa;
          box-shadow: 0 0 0 4px rgba(82, 124, 109, 0.1);
        }

        .input::placeholder {
          color: #b1b9b5;
        }

        textarea.input {
          min-height: 102px;
          line-height: 1.55;
        }

        select.input {
          cursor: pointer;
        }

        .gst-card {
          overflow: hidden;
          border: 1px solid #dfe5de;
          border-radius: 16px;
          background: #fbfcf8;
          transition: 160ms ease;
        }

        .gst-card.is-enabled {
          border-color: #c8d9ad;
          background: #f8fbf1;
        }

        .gst-toggle-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 17px;
          cursor: pointer;
        }

        .gst-copy {
          min-width: 0;
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 4px;
        }

        .gst-copy strong,
        .availability-toggle strong {
          color: var(--bd-ink);
          font-size: 12px;
        }

        .gst-copy small,
        .availability-toggle small {
          color: #8a9690;
          font-size: 10px;
        }

        .gst-arrow {
          color: #9aa69f;
          font-size: 15px;
        }

        .custom-checkbox {
          position: relative;
          width: 21px;
          height: 21px;
          flex: 0 0 21px;
        }

        .custom-checkbox input {
          position: absolute;
          inset: 0;
          z-index: 2;
          width: 100%;
          height: 100%;
          margin: 0;
          opacity: 0;
          cursor: pointer;
        }

        .checkbox-box {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          border: 1px solid #cdd6ce;
          border-radius: 6px;
          background: white;
          color: transparent;
          font-size: 12px;
          font-weight: 900;
          transition: 150ms ease;
        }

        .custom-checkbox input:checked + .checkbox-box {
          border-color: var(--bd-green);
          background: var(--bd-green);
          color: white;
        }

        .gst-field {
          padding: 0 17px 17px;
        }

        .table-list,
        .menu-list {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .table-row {
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr) 30px;
          gap: 13px;
          align-items: center;
          padding: 15px;
          border: 1px solid #e0e5df;
          border-radius: 17px;
          background: #fff;
          transition: 150ms ease;
        }

        .table-row:hover,
        .menu-card:hover {
          border-color: #cbd7cc;
          box-shadow: 0 7px 24px rgba(25, 55, 45, 0.04);
        }

        .row-number {
          color: #9aab9f;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 11px;
          font-weight: 700;
        }

        .table-fields {
          display: grid;
          grid-template-columns: 1.4fr 0.6fr 1fr;
          gap: 13px;
          align-items: end;
        }

        .icon-remove {
          width: 29px;
          height: 29px;
          border: 0;
          border-radius: 50%;
          background: #f5f6f2;
          color: #87938d;
          font-size: 20px;
          line-height: 1;
          cursor: pointer;
          transition: 150ms ease;
        }

        .icon-remove:hover {
          background: #fff0ee;
          color: #a74337;
        }

        .empty-state {
          display: flex;
          align-items: center;
          flex-direction: column;
          justify-content: center;
          min-height: 220px;
          padding: 32px;
          border: 1px dashed #cfd8d0;
          border-radius: 18px;
          background: #fcfdf9;
          text-align: center;
        }

        .empty-icon {
          width: 45px;
          height: 45px;
          display: grid;
          place-items: center;
          margin-bottom: 13px;
          border-radius: 50%;
          background: #eef5dd;
          color: #6f8d4e;
          font-size: 18px;
        }

        .empty-state strong {
          color: var(--bd-green);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 17px;
          font-weight: 600;
        }

        .empty-state span {
          margin-top: 5px;
          color: #8b9791;
          font-size: 11px;
        }

        .text-action {
          margin-top: 16px;
          border: 0;
          background: transparent;
          color: var(--bd-green);
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .text-action:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .menu-card {
          padding: 17px;
          border: 1px solid #e0e5df;
          border-radius: 18px;
          background: white;
          transition: 150ms ease;
        }

        .menu-card-top {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 18px;
        }

        .menu-card-top strong {
          display: block;
          color: var(--bd-green);
          font-size: 12px;
        }

        .menu-card-top span {
          display: block;
          margin-top: 3px;
          color: #9aa59f;
          font-size: 9px;
        }

        .remove-link {
          margin-left: auto;
          border: 0;
          background: transparent;
          color: #9b6b64;
          font-size: 10px;
          cursor: pointer;
        }

        .remove-link:hover {
          color: #a74337;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .menu-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .availability-toggle {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 17px;
          padding-top: 14px;
          border-top: 1px solid #edf0eb;
          cursor: pointer;
        }

        .availability-toggle > span:last-child {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .completion-content {
          min-height: 520px;
          display: flex;
          align-items: center;
          flex-direction: column;
          justify-content: center;
          text-align: center;
          animation: stepIn 300ms ease both;
        }

        .completion-icon {
          width: 62px;
          height: 62px;
          display: grid;
          place-items: center;
          border: 7px solid #eff5e5;
          border-radius: 50%;
          background: var(--bd-green);
          color: var(--bd-lime);
          font-size: 20px;
          font-weight: 900;
        }

        .completion-content .eyebrow {
          margin-top: 22px;
        }

        .completion-content h1 {
          margin: 11px 0 0;
          color: var(--bd-green);
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(35px, 4vw, 51px);
          line-height: 1;
          letter-spacing: -0.045em;
          font-weight: 500;
        }

        .completion-content h1 em {
          font-weight: 400;
        }

        .completion-copy {
          max-width: 590px;
          margin: 15px auto 0;
          color: #7e8a84;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 13px;
          line-height: 1.65;
        }

        .founder-banner {
          width: 100%;
          max-width: 650px;
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 25px;
          padding: 13px 15px;
          border: 1px solid #d3dfbd;
          border-radius: 16px;
          background: #f4f8e9;
          text-align: left;
        }

        .founder-banner-icon {
          width: 37px;
          height: 37px;
          flex: 0 0 37px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: var(--bd-lime);
          color: var(--bd-green);
          font-size: 10px;
          font-weight: 900;
        }

        .founder-banner div:nth-child(2) {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .founder-banner span {
          color: #71834e;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 0.16em;
        }

        .founder-banner strong {
          color: var(--bd-green);
          font-family: Georgia, "Times New Roman", serif;
          font-size: 14px;
          font-weight: 600;
        }

        .founder-banner-arrow {
          color: #779058;
          font-size: 18px;
        }

        .summary-grid {
          width: 100%;
          max-width: 650px;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin-top: 12px;
          text-align: left;
        }

        .summary-grid > div {
          border-color: #e1e6df !important;
          background: #fbfcf8 !important;
          border-radius: 14px !important;
          padding: 13px !important;
        }

        .summary-grid > div > div:first-child {
          color: #96a19b !important;
          font-size: 8px !important;
          letter-spacing: 0.15em !important;
        }

        .summary-grid > div > div:last-child {
          color: var(--bd-green) !important;
          font-size: 12px !important;
        }

        .primary-action {
          min-height: 46px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          border: 0;
          border-radius: 999px;
          background: var(--bd-green);
          color: white;
          padding: 0 20px;
          font-size: 11px;
          font-weight: 800;
          box-shadow: 0 9px 20px rgba(4, 62, 49, 0.13);
          cursor: pointer;
          transition:
            transform 150ms ease,
            box-shadow 150ms ease,
            background 150ms ease;
        }

        .primary-action:hover:not(:disabled) {
          background: #075442;
          transform: translateY(-1px);
          box-shadow: 0 12px 25px rgba(4, 62, 49, 0.18);
        }

        .primary-action:disabled {
          cursor: not-allowed;
          opacity: 0.58;
        }

        .primary-action-large {
          width: 100%;
          max-width: 650px;
          margin-top: 13px;
          min-height: 52px;
          border-radius: 14px;
        }

        .spinner {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255,255,255,.35);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 700ms linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .secure-note {
          margin: 11px 0 0;
          color: #a0aaa5;
          font-size: 9px;
        }

        .form-navigation {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-top: 20px;
        }

        .back-action {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 46px;
          border: 1px solid #dfe4de;
          border-radius: 999px;
          background: rgba(255,255,255,.72);
          color: #6f7c75;
          padding: 0 17px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: 150ms ease;
        }

        .back-action:hover:not(:disabled) {
          border-color: #c9d3ca;
          color: var(--bd-green);
        }

        .back-action:disabled {
          visibility: hidden;
        }

        .nav-complete {
          min-height: 46px;
          display: inline-flex;
          align-items: center;
          color: #87938d;
          font-size: 10px;
          font-weight: 700;
        }

        @media (max-width: 980px) {
          .onboarding-grid {
            grid-template-columns: 1fr;
          }

          .brand-panel {
            min-height: auto;
          }

          .brand-panel-inner {
            min-height: auto;
            padding: 28px 28px 30px;
          }

          .brand-copy {
            margin-top: 0;
            padding: 42px 0 22px;
          }

          .brand-copy h2 {
            font-size: clamp(42px, 8vw, 62px);
          }

          .brand-points,
          .brand-footer {
            display: none;
          }

          .founder-offer {
            max-width: 650px;
          }

          .form-panel-inner {
            min-height: auto;
          }
        }

        @media (max-width: 700px) {
          .brand-panel {
            display: none;
          }

          .mobile-brand {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding-bottom: 24px;
          }

          .brand-mark-dark {
            background: var(--bd-green);
            color: var(--bd-lime);
          }

          .mobile-offer {
            max-width: 185px;
            border: 1px solid #d4e1bc;
            border-radius: 999px;
            background: #f1f7e5;
            color: #71834e;
            padding: 8px 10px;
            font-size: 7px;
            line-height: 1.35;
            text-align: center;
            font-weight: 900;
            letter-spacing: 0.12em;
          }

          .form-panel-inner {
            padding: 22px 16px 24px;
          }

          .form-topbar {
            align-items: center;
          }

          .save-note {
            display: none;
          }

          .progress-wrap {
            margin: 25px 0 25px;
          }

          .progress-steps {
            grid-template-columns: repeat(6, minmax(48px, 1fr));
            gap: 5px;
            overflow-x: auto;
            padding-bottom: 3px;
          }

          .progress-step {
            flex-direction: column;
            justify-content: flex-start;
            gap: 5px;
            font-size: 7px;
            text-align: center;
          }

          .progress-icon {
            width: 23px;
            height: 23px;
            flex-basis: 23px;
          }

          .content-card {
            border-radius: 20px;
            padding: 22px 17px;
          }

          .step-intro {
            flex-direction: column;
            gap: 18px;
            padding-bottom: 22px;
          }

          .step-intro-copy {
            gap: 11px;
          }

          .step-number {
            padding-top: 5px;
            font-size: 10px;
          }

          .step-intro h1 {
            font-size: 33px;
          }

          .step-intro p {
            font-size: 12px;
          }

          .secondary-action {
            align-self: flex-start;
          }

          .field-grid,
          .menu-fields {
            grid-template-columns: 1fr;
          }

          .table-row {
            grid-template-columns: 25px minmax(0, 1fr) 29px;
            padding: 12px;
          }

          .table-fields {
            grid-template-columns: 1fr;
          }

          .table-fields .input {
            min-height: 44px;
          }

          .summary-grid {
            grid-template-columns: 1fr;
          }

          .completion-content {
            min-height: 0;
          }

          .completion-content h1 {
            font-size: 38px;
          }

          .founder-banner {
            align-items: flex-start;
          }

          .founder-banner-arrow {
            display: none;
          }

          .form-navigation {
            margin-top: 14px;
          }

          .back-action,
          .primary-action {
            min-height: 45px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .step-content,
          .completion-content,
          .spinner {
            animation: none !important;
          }

          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </main>
  );
}

/*
 * -------------------------------------------------------------
 * Presentation helpers
 * -------------------------------------------------------------
 */

function StepIntro({
  number,
  title,
  description,
  action,
}: {
  number: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="step-intro">
      <div className="step-intro-copy">
        <span className="step-number">{number}</span>

        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>

      {action}
    </div>
  );
}

/*
 * -------------------------------------------------------------
 * Field
 * -------------------------------------------------------------
 */

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#718078]">
        {label}
        {required && (
          <span className="ml-1 text-[#b14e45]">*</span>
        )}
      </label>

      {children}
    </div>
  );
}

/*
 * -------------------------------------------------------------
 * Summary
 * -------------------------------------------------------------
 */

function Summary({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </div>

      <div className="mt-1 font-medium text-gray-900">
        {value}
      </div>
    </div>
  );
}
