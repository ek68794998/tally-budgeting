import { dangerouslyMockPartial } from "@ekumlin/typescript-toolkit/testing";
import { addToast, type useDisclosure } from "@heroui/react";
import { buildCategory } from "@tally/data-models/testing/fixtures";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditModalForm } from "../../modal/editModalForm";
import { CategoryEditModal } from "./categoryEditModal";

vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@heroui/react")>()),
  addToast: vi.fn(),
}));
vi.mock("../../modal/editModalForm", () => ({
  EditModalForm: vi.fn(({ children }: { children: React.ReactNode }) => (
    <div data-testid="edit-modal-form">{children}</div>
  )),
}));

const modalState = dangerouslyMockPartial<ReturnType<typeof useDisclosure>>({
  isOpen: true,
  onOpenChange: vi.fn(),
});

const lastFormProps = () => vi.mocked(EditModalForm).mock.lastCall?.[0];

describe("CategoryEditModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("edits and saves the category label", async () => {
    const onSaveAsync = vi.fn(() => Promise.resolve());
    const category = buildCategory({ label: "Food" });

    render(
      <CategoryEditModal
        category={category}
        modalState={modalState}
        onSaveAsync={onSaveAsync}
      />,
    );

    expect(screen.getByText("Edit Food")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Label"), {
      target: { value: "Groceries" },
    });
    await act(() => lastFormProps()?.onSave(false) ?? Promise.resolve());

    expect(onSaveAsync).toHaveBeenCalledWith({
      ...category,
      label: "Groceries",
    });

    act(() => {
      lastFormProps()?.onSaveError(new Error("nope"));
    });

    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ color: "danger" }),
    );
  });

  it("titles a new category and disables saving without a label", () => {
    render(
      <CategoryEditModal
        category={buildCategory({ label: "" })}
        modalState={modalState}
        onSaveAsync={vi.fn()}
      />,
    );

    expect(screen.getByText("New Category")).toBeInTheDocument();
    expect(lastFormProps()?.isSaveDisabled).toBe(true);
  });

  it("stays closed without a category", () => {
    render(
      <CategoryEditModal
        category={null}
        modalState={modalState}
        onSaveAsync={vi.fn()}
      />,
    );

    expect(screen.queryByTestId("edit-modal-form")).toBeNull();
  });
});
