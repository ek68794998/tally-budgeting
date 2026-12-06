import { dangerouslyMockPartial } from "@ekumlin/typescript-toolkit/testing";
import { addToast, type useDisclosure } from "@heroui/react";
import {
  buildSubcategory,
  buildTransactionRule,
} from "@tally/data-models/testing/fixtures";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SelectSubcategory } from "../common/selectSubcategory";
import { EditModalForm } from "../modal/editModalForm";
import { RuleEditMerchantMatchAlert } from "./ruleEditMerchantMatchAlert";
import { RuleEditModal } from "./ruleEditModal";

vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@heroui/react")>()),
  addToast: vi.fn(),
}));
vi.mock("../common/selectSubcategory", () => ({
  SelectSubcategory: vi.fn(() => <div data-testid="select-subcategory" />),
}));
vi.mock("../modal/editModalForm", () => ({
  EditModalForm: vi.fn(({ children }: { children: React.ReactNode }) => (
    <div data-testid="edit-modal-form">{children}</div>
  )),
}));
vi.mock("./ruleEditMerchantMatchAlert", () => ({
  RuleEditMerchantMatchAlert: vi.fn(() => <div data-testid="match-alert" />),
}));

const modalState = dangerouslyMockPartial<ReturnType<typeof useDisclosure>>({
  isOpen: true,
  onOpenChange: vi.fn(),
});

const lastFormProps = () => vi.mocked(EditModalForm).mock.lastCall?.[0];
const lastAlertProps = () =>
  vi.mocked(RuleEditMerchantMatchAlert).mock.lastCall?.[0];

const coffee = buildTransactionRule({
  active: false,
  matcher: { flags: "i", pattern: "coffee" },
  merchantName: "Coffee",
});

const renderModal = (
  props: Partial<React.ComponentProps<typeof RuleEditModal>> = {},
) => {
  const onSaveAsync = vi.fn(() => Promise.resolve());

  render(
    <RuleEditModal
      modalState={modalState}
      onSaveAsync={onSaveAsync}
      rule={coffee}
      {...props}
    />,
  );

  return { onSaveAsync };
};

describe("RuleEditModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("edits and saves an existing rule as active", async () => {
    const { onSaveAsync } = renderModal({ merchantToMatch: "SQ *COFFEE" });

    expect(screen.getByText("Edit Coffee")).toBeInTheDocument();
    expect(lastAlertProps()).toEqual({
      isRegexMismatch: false,
      merchantToMatch: "SQ *COFFEE",
    });

    fireEvent.click(screen.getByText("Case-sensitive?"));
    act(() => {
      vi.mocked(SelectSubcategory).mock.lastCall?.[0].onChange(
        buildSubcategory({ id: 9 }),
      );
    });

    expect(lastAlertProps()?.isRegexMismatch).toBe(true);

    await act(() => lastFormProps()?.onSave(false) ?? Promise.resolve());

    expect(onSaveAsync).toHaveBeenCalledWith({
      ...coffee,
      active: true,
      matcher: { flags: "", pattern: "coffee" },
      subcategoryId: 9,
    });

    act(() => {
      lastFormProps()?.onSaveError(new Error("nope"));
    });

    expect(addToast).toHaveBeenCalledOnce();
  });

  it("derives the expression from a new rule's merchant until it is edited", () => {
    renderModal({
      rule: buildTransactionRule({
        matcher: { flags: "i", pattern: "" },
        merchantName: "",
      }),
    });

    expect(screen.getByText("New Rule")).toBeInTheDocument();
    expect(lastFormProps()?.isSaveDisabled).toBe(true);

    const [merchantInput, regexInput] = screen.getAllByRole("textbox");
    fireEvent.change(merchantInput ?? document.body, {
      target: { value: "Coffee" },
    });

    expect(regexInput).toHaveValue("Coffee");
    expect(lastFormProps()?.isSaveDisabled).toBe(false);

    fireEvent.change(regexInput ?? document.body, {
      target: { value: "(" },
    });
    fireEvent.change(merchantInput ?? document.body, {
      target: { value: "Coffee Shop" },
    });

    expect(regexInput).toHaveValue("(");
    expect(lastFormProps()?.isSaveDisabled).toBe(true);
  });

  it("stays closed without a rule", () => {
    renderModal({ rule: null });

    expect(screen.queryByTestId("edit-modal-form")).toBeNull();
  });
});
