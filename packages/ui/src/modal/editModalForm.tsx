import { toError } from "@ekumlin/typescript-toolkit/error";
import { Enter } from "@ekumlin/typescript-toolkit/io";
import { Button, Checkbox, ModalFooter } from "@heroui/react";
import { useTranslations } from "next-intl";
import { type FormEvent, type KeyboardEvent, useState } from "react";

interface Props {
  children: React.ReactNode;
  isSaveDisabled: boolean;
  onClose: () => void;
  onSave: (createMore: boolean) => Promise<void>;
  onSaveError: (error: Error) => void;
  showCreateMore?: boolean;
}

const isTextareaSubmitShortcut = (event: KeyboardEvent<HTMLFormElement>) =>
  event.key === Enter &&
  (event.metaKey || event.ctrlKey) &&
  event.target instanceof HTMLTextAreaElement;

/**
 * Wraps edit modal content in a form so that pressing Enter in a text input submits it (native
 * implicit submission). Textareas keep Enter for new lines and submit on Cmd/Ctrl+Enter instead.
 */
export const EditModalForm: React.FC<Props> = ({
  children,
  isSaveDisabled,
  onClose,
  onSave,
  onSaveError,
  showCreateMore,
}) => {
  const t = useTranslations();

  const [isCreateMore, setIsCreateMore] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleClose = () => {
    setIsSaving(false);
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSaveDisabled || isSaving) {
      return;
    }

    const callbackAsync = async () => {
      try {
        setIsSaving(true);
        await onSave(isCreateMore);

        if (!isCreateMore) {
          handleClose();
        }
      } catch (error) {
        onSaveError(toError(error));
      } finally {
        setIsSaving(false);
      }
    };

    void callbackAsync();
  };

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLFormElement>) => {
    if (isTextareaSubmitShortcut(event)) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  };

  return (
    <form
      className="contents"
      noValidate={true}
      onKeyDownCapture={handleKeyDownCapture}
      onSubmit={handleSubmit}
    >
      {children}
      <ModalFooter>
        {showCreateMore ? (
          <Checkbox
            isSelected={isCreateMore}
            onValueChange={setIsCreateMore}
            size="sm"
          >
            {t("common.actions.createMore")}
          </Checkbox>
        ) : null}
        <div className="flex-1" />
        <Button disabled={isSaving} onPress={handleClose} variant="light">
          {t("common.actions.cancel")}
        </Button>
        <Button
          color={isSaveDisabled ? undefined : "primary"}
          disabled={isSaveDisabled}
          isLoading={isSaving}
          type="submit"
          variant="solid"
        >
          {t("common.actions.save")}
        </Button>
      </ModalFooter>
    </form>
  );
};
