import { Modal, ModalContent } from "@heroui/react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EditModalForm } from "./editModalForm";

const renderForm = (
  props: Partial<React.ComponentProps<typeof EditModalForm>> = {},
) => {
  const handlers = {
    onClose: vi.fn(),
    onSave: vi.fn((_createMore: boolean) => Promise.resolve()),
    onSaveError: vi.fn(),
  };

  render(
    <Modal isOpen={true}>
      <ModalContent>
        <EditModalForm isSaveDisabled={false} {...handlers} {...props}>
          <input aria-label="Name" />
          <textarea aria-label="Notes" />
        </EditModalForm>
      </ModalContent>
    </Modal>,
  );

  return handlers;
};

describe("EditModalForm", () => {
  it("saves and closes", async () => {
    const { onClose, onSave } = renderForm();

    act(() => {
      fireEvent.click(screen.getByText("Save"));
    });

    expect(onSave).toHaveBeenCalledWith(false);
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it("stays open after saving when creating more", async () => {
    const { onClose, onSave } = renderForm({ showCreateMore: true });

    fireEvent.click(screen.getByText("Create More"));
    act(() => {
      fireEvent.click(screen.getByText("Save"));
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(true);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("reports save errors and cancels", async () => {
    const handlers = renderForm({
      onSave: vi.fn(() => Promise.reject(new Error("nope"))),
    });

    act(() => {
      fireEvent.click(screen.getByText("Save"));
    });

    await waitFor(() => {
      expect(handlers.onSaveError).toHaveBeenCalledWith(new Error("nope"));
    });

    fireEvent.click(screen.getByText("Cancel"));

    expect(handlers.onClose).toHaveBeenCalledOnce();
  });

  it("hides the create-more option by default and does not save when disabled", () => {
    const { onSave } = renderForm({ isSaveDisabled: true });

    act(() => {
      fireEvent.submit(screen.getByLabelText("Name"));
    });

    expect(screen.queryByText("Create More")).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("submits when the form is submitted from an input", () => {
    const { onSave } = renderForm();

    act(() => {
      fireEvent.submit(screen.getByLabelText("Name"));
    });

    expect(onSave).toHaveBeenCalledWith(false);
  });

  it.each([
    {
      expected: 1,
      key: "Enter",
      label: "Cmd+Enter",
      modifiers: { metaKey: true },
    },
    {
      expected: 1,
      key: "Enter",
      label: "Ctrl+Enter",
      modifiers: { ctrlKey: true },
    },
    { expected: 0, key: "Enter", label: "Enter", modifiers: {} },
    {
      expected: 0,
      key: "Enter",
      label: "Shift+Enter",
      modifiers: { shiftKey: true },
    },
    { expected: 0, key: "a", label: "Cmd+A", modifiers: { metaKey: true } },
  ])(
    "saves $expected time(s) on $label in a textarea",
    ({ expected, key, modifiers }) => {
      const { onSave } = renderForm();

      act(() => {
        fireEvent.keyDown(screen.getByLabelText("Notes"), {
          key,
          ...modifiers,
        });
      });

      expect(onSave).toHaveBeenCalledTimes(expected);
    },
  );
});
