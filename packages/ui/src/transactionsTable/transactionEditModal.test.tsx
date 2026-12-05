import { dangerouslyMockPartial } from "@ekumlin/typescript-toolkit/testing";
import { addToast, type useDisclosure } from "@heroui/react";
import { buildTransaction } from "@tally/data-models/testing/fixtures";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditModalForm } from "../modal/editModalForm";
import { TransactionEditModal } from "./transactionEditModal";

vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@heroui/react")>()),
  addToast: vi.fn(),
}));
vi.mock("../common/selectAccount", () => ({
  SelectAccount: vi.fn(() => <div data-testid="select-account" />),
}));
vi.mock("../common/selectSubcategory", () => ({
  SelectSubcategory: vi.fn(() => <div data-testid="select-subcategory" />),
}));
vi.mock("../modal/editModalForm", () => ({
  EditModalForm: vi.fn(({ children }: { children: React.ReactNode }) => (
    <div data-testid="edit-modal-form">{children}</div>
  )),
}));
vi.mock("./transactionEditDirectionButtons", () => ({
  TransactionEditDirectionButtons: vi.fn(() => <div data-testid="direction" />),
}));
vi.mock("./transactionHappinessSelect", () => ({
  TransactionHappinessSelect: vi.fn(() => <div data-testid="happiness" />),
}));

const coffee = buildTransaction({ accountId: 1, amountCents: 4_50 });

const modalState = dangerouslyMockPartial<ReturnType<typeof useDisclosure>>({
  isOpen: true,
  onOpenChange: vi.fn(),
});

const lastFormProps = () => vi.mocked(EditModalForm).mock.lastCall?.[0];

describe("TransactionEditModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("edits an existing transaction and closes after saving", async () => {
    const onSaveAsync = vi.fn(() => Promise.resolve());

    render(
      <TransactionEditModal
        modalState={modalState}
        onSaveAsync={onSaveAsync}
        transaction={coffee}
      />,
    );

    expect(
      screen.getByText("Edit $4.50 transaction with Coffee Shop"),
    ).toBeInTheDocument();
    expect(lastFormProps()).toMatchObject({
      isSaveDisabled: false,
      showCreateMore: false,
    });

    await act(() => lastFormProps()?.onSave(false) ?? Promise.resolve());

    expect(onSaveAsync).toHaveBeenCalledWith({
      ...coffee,
      date: "2025-01-15T12:00:00Z",
    });
    expect(addToast).not.toHaveBeenCalled();
  });

  it("offers creating more for a new transaction, then resets and confirms", async () => {
    render(
      <TransactionEditModal
        modalState={modalState}
        onSaveAsync={vi.fn(() => Promise.resolve())}
        transaction={{ ...coffee, merchant: "" }}
      />,
    );

    expect(screen.getByText("New Transaction")).toBeInTheDocument();
    expect(lastFormProps()).toMatchObject({
      isSaveDisabled: true,
      showCreateMore: true,
    });

    await act(() => lastFormProps()?.onSave(true) ?? Promise.resolve());

    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ color: "success" }),
    );
  });

  it("saves the one-time flag from its switch", async () => {
    const onSaveAsync = vi.fn(() => Promise.resolve());

    render(
      <TransactionEditModal
        modalState={modalState}
        onSaveAsync={onSaveAsync}
        transaction={coffee}
      />,
    );

    expect(
      screen.getByText(
        "Excluded from budget totals; shown separately in Quick Pulse and the budget breakdown.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("switch", { name: /One-time Purchase/u }));

    await act(() => lastFormProps()?.onSave(false) ?? Promise.resolve());

    expect(onSaveAsync).toHaveBeenCalledWith(
      expect.objectContaining({ isOneTime: true }),
    );
  });

  it("toasts when saving fails", () => {
    render(
      <TransactionEditModal
        modalState={modalState}
        onSaveAsync={vi.fn()}
        transaction={coffee}
      />,
    );

    lastFormProps()?.onSaveError(new Error("nope"));

    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ color: "danger" }),
    );
  });

  it("stays closed without a transaction", () => {
    render(
      <TransactionEditModal
        modalState={modalState}
        onSaveAsync={vi.fn()}
        transaction={null}
      />,
    );

    expect(screen.queryByTestId("edit-modal-form")).toBeNull();
  });
});
