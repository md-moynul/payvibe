"use client";

import React, { useState } from "react";
import {
  Alert,
  AlertContent,
  AlertIndicator,
  AlertTitle,
  Button,
  Card,
  CardContent,
  Chip,
  Modal,
  Spinner,
  toast,
} from "@heroui/react";
import { CheckCircle2, History, Percent, Save, X } from "lucide-react";
import {
  useGetAdminFeeSettingsQuery,
  useUpdateAdminFeeSettingsMutation,
} from "@/redux/features/admin/admin.api";
import { validateFeeRate } from "@/lib/fee-validation";

export default function TreasuryFeeSettingsCard() {
  const {
    data: res,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAdminFeeSettingsQuery();
  const [updateFees, { isLoading: saving }] =
    useUpdateAdminFeeSettingsMutation();

  const settings = res?.data?.settings;
  const history = res?.data?.history ?? [];

  const [draftRates, setDraftRates] = useState<{
    deposit: string;
    withdrawal: string;
    transfer: string;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const depositRate =
    draftRates?.deposit ?? String(settings?.depositFeeRate ?? 0);
  const withdrawalRate =
    draftRates?.withdrawal ?? String(settings?.withdrawalFeeRate ?? 1);
  const transferRate =
    draftRates?.transfer ?? String(settings?.transferFeeRate ?? 0.5);

  const updateDraftField = (
    field: "deposit" | "withdrawal" | "transfer",
    val: string,
  ) => {
    setDraftRates({
      deposit: depositRate,
      withdrawal: withdrawalRate,
      transfer: transferRate,
      [field]: val,
    });
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!settings || isError) return;

    const depCheck = validateFeeRate(depositRate, "Deposit Fee");
    if (!depCheck.ok) {
      setErrorMsg(depCheck.error);
      return;
    }
    const wdCheck = validateFeeRate(withdrawalRate, "Withdrawal Fee");
    if (!wdCheck.ok) {
      setErrorMsg(wdCheck.error);
      return;
    }
    const trCheck = validateFeeRate(transferRate, "Internal Transfer Fee");
    if (!trCheck.ok) {
      setErrorMsg(trCheck.error);
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmedSave = async () => {
    if (!settings || isError) return;

    const depCheck = validateFeeRate(depositRate, "Deposit Fee");
    const wdCheck = validateFeeRate(withdrawalRate, "Withdrawal Fee");
    const trCheck = validateFeeRate(transferRate, "Internal Transfer Fee");
    if (!depCheck.ok || !wdCheck.ok || !trCheck.ok) return;

    try {
      const result = await updateFees({
        depositFeeRate: depCheck.value,
        withdrawalFeeRate: wdCheck.value,
        transferFeeRate: trCheck.value,
        reason: reason.trim() || undefined,
      }).unwrap();

      toast.success(result.message || "Transaction fee settings updated.");
      setDraftRates(null);
      setReason("");
      setConfirmOpen(false);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to update fee settings.";
      setErrorMsg(msg);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <Card className="p-0 rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-(--border) pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#635BFF]/10 text-[#635BFF] dark:text-[#8B83FF] flex items-center justify-center shrink-0">
                <Percent className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-(--text-primary)">
                  Transaction Fee Settings
                </h2>
                <p className="text-xs text-(--text-muted) mt-0.5">
                  Configure percentage-based banking fees applied atomically on
                  new transactions.
                </p>
              </div>
            </div>

            {settings && (
              <div className="flex items-center gap-2">
                <Chip
                  size="sm"
                  variant="soft"
                  color={settings.isDefault ? "default" : "success"}
                  className="text-xs font-semibold h-6 px-2.5"
                >
                  {settings.isDefault
                    ? "System Defaults"
                    : `Updated by ${settings.updatedByName}`}
                </Chip>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-(--text-muted)">
              <Spinner size="sm" />
              <span>Loading fee configuration...</span>
            </div>
          ) : isError || !settings ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
            >
              <div>
                <p className="font-semibold">
                  Unable to load transaction fee settings.
                </p>
                <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                  Settings must load successfully before they can be edited.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                isDisabled={isFetching}
                onPress={() => {
                  void refetch();
                }}
                className="shrink-0"
              >
                {isFetching ? "Retrying..." : "Retry"}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Fee Edit Form */}
              <form
                onSubmit={handleOpenConfirm}
                className="lg:col-span-7 space-y-4"
              >
                {errorMsg && (
                  <Alert
                    status="danger"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                  >
                    <AlertIndicator className="text-rose-600 dark:text-rose-400" />
                    <AlertContent>
                      <AlertTitle className="text-xs font-medium text-rose-900 dark:text-rose-200">
                        {errorMsg}
                      </AlertTitle>
                    </AlertContent>
                  </Alert>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fee-deposit"
                      className="block text-xs font-semibold text-(--text-secondary)"
                    >
                      Deposit Fee (%)
                    </label>
                    <input
                      id="fee-deposit"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      disabled={saving || isFetching}
                      value={depositRate}
                      onChange={(e) =>
                        updateDraftField("deposit", e.target.value)
                      }
                      className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm font-mono font-semibold text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                    />
                    <p className="text-[11px] text-(--text-muted)">
                      Default: 0%
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fee-withdrawal"
                      className="block text-xs font-semibold text-(--text-secondary)"
                    >
                      Withdrawal Fee (%)
                    </label>
                    <input
                      id="fee-withdrawal"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      disabled={saving || isFetching}
                      value={withdrawalRate}
                      onChange={(e) =>
                        updateDraftField("withdrawal", e.target.value)
                      }
                      className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm font-mono font-semibold text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                    />
                    <p className="text-[11px] text-(--text-muted)">
                      Default: 1%
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fee-transfer"
                      className="block text-xs font-semibold text-(--text-secondary)"
                    >
                      Transfer Fee (%)
                    </label>
                    <input
                      id="fee-transfer"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                      disabled={saving || isFetching}
                      value={transferRate}
                      onChange={(e) =>
                        updateDraftField("transfer", e.target.value)
                      }
                      className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm font-mono font-semibold text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                    />
                    <p className="text-[11px] text-(--text-muted)">
                      Default: 0.5%
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="fee-reason"
                    className="block text-xs font-semibold text-(--text-secondary)"
                  >
                    Update Reason / Governance Note (Optional)
                  </label>
                  <input
                    id="fee-reason"
                    type="text"
                    maxLength={300}
                    disabled={saving}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g., Q4 treasury fee schedule update"
                    className="w-full h-10 px-3.5 rounded-xl border border-(--border) bg-(--surface-secondary)/40 text-sm text-(--text-primary) focus:outline-none focus:border-[#635BFF]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-(--text-muted)">
                    {settings?.updatedAt
                      ? `Last updated ${new Date(settings.updatedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })} by ${settings.updatedByName}`
                      : "Using default system rates (never modified yet)"}
                  </p>

                  <Button
                    type="submit"
                    variant="primary"
                    isDisabled={saving || isFetching}
                    className="h-9.5 px-4 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold text-xs sm:text-sm cursor-pointer shrink-0"
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save Fee Settings
                  </Button>
                </div>
              </form>

              {/* Right: Recent Fee Change History */}
              <div className="lg:col-span-5 rounded-xl border border-(--border) bg-(--surface-secondary)/30 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#635BFF] dark:text-[#8B83FF]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-(--text-secondary)">
                    Fee Change History
                  </h3>
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-(--text-muted) py-4 text-center">
                    No fee rate changes have been recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-(--border) bg-(--surface) p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-(--text-primary) truncate">
                            {item.actorName}
                          </span>
                          <span className="text-[11px] text-(--text-muted) shrink-0">
                            {new Date(item.createdAt).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" },
                            )}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-(--text-secondary)">
                          Dep {item.previousRates.depositFeeRate}%→
                          {item.newRates.depositFeeRate}% · WD{" "}
                          {item.previousRates.withdrawalFeeRate}%→
                          {item.newRates.withdrawalFeeRate}% · Tr{" "}
                          {item.previousRates.transferFeeRate}%→
                          {item.newRates.transferFeeRate}%
                        </p>
                        {item.reason && (
                          <p className="text-[11px] text-(--text-muted) truncate">
                            {item.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Confirmation Modal */}
      {confirmOpen && (
        <Modal.Backdrop
          isOpen
          isDismissable={!saving}
          onOpenChange={(open) => {
            if (!open && !saving) setConfirmOpen(false);
          }}
          className="bg-black/55 p-4 backdrop-blur-[2px]"
        >
          <Modal.Container placement="center">
            <Modal.Dialog
              aria-label="Confirm Fee Settings Update"
              className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-(--text-primary)">
                    Confirm Fee Rate Changes
                  </h2>
                  <p className="text-xs text-(--text-muted) mt-0.5">
                    New rates apply immediately to future transactions. Existing
                    completed transactions retain their original fees.
                  </p>
                </div>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="Close confirmation modal"
                  onPress={() => setConfirmOpen(false)}
                  isDisabled={saving}
                  className="cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="rounded-xl border border-(--border) bg-(--surface-secondary)/40 p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-(--text-secondary)">Deposit Fee</span>
                  <span className="font-mono font-bold text-(--text-primary)">
                    {settings?.depositFeeRate ?? 0}% → {Number(depositRate)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-(--text-secondary)">
                    Withdrawal Fee
                  </span>
                  <span className="font-mono font-bold text-(--text-primary)">
                    {settings?.withdrawalFeeRate ?? 1}% →{" "}
                    {Number(withdrawalRate)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-(--text-secondary)">
                    Internal Transfer Fee
                  </span>
                  <span className="font-mono font-bold text-(--text-primary)">
                    {settings?.transferFeeRate ?? 0.5}% → {Number(transferRate)}
                    %
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-(--border)">
                <Button
                  type="button"
                  variant="outline"
                  onPress={() => setConfirmOpen(false)}
                  isDisabled={saving}
                  className="h-9.5 px-4 rounded-xl border-(--border) cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onPress={handleConfirmedSave}
                  isDisabled={saving}
                  className="h-9.5 px-4 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] !text-white font-semibold gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{saving ? "Saving..." : "Confirm & Save"}</span>
                </Button>
              </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </>
  );
}
