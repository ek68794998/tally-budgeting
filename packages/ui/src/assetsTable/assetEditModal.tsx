import { invariant } from "@ekumlin/typescript-toolkit/values";
import {
  addToast,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  NumberInput,
  Select,
  SelectItem,
  type useDisclosure,
} from "@heroui/react";
import { type AccountProviderType } from "@tally/data-models/contracts/accountProviderType";
import { type Asset } from "@tally/data-models/contracts/asset";
import {
  type AssetType,
  AssetTypeKeys,
  assetTypeSchema,
} from "@tally/data-models/contracts/assetType";
import { Dollars } from "@tally/utilities/financial/dollars";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SelectProvider } from "../common/selectProvider";
import { EditModalForm } from "../modal/editModalForm";

interface Props {
  asset: Asset | null;
  isNew: boolean;
  modalState: ReturnType<typeof useDisclosure>;
  onSaveAsync: (asset: Asset) => Promise<void>;
}

export const AssetEditModal: React.FC<Props> = ({
  asset,
  isNew,
  modalState: { isOpen, onOpenChange },
  onSaveAsync: onSave,
}) => {
  const t = useTranslations();

  const [provider, setProvider] = useState<AccountProviderType | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AssetType>("fixed_asset");
  const [value, setValue] = useState(0);

  const isModalOpen = isOpen && !!asset;

  const canSave = !!(name && value >= 0);

  useEffect(() => {
    if (!asset) {
      return;
    }

    setName(asset.name);
    setProvider(asset.provider);
    setType(asset.type);
    setValue(Dollars.fromCents(asset.valueCents));
  }, [asset]);

  const title = isNew
    ? t("assets.listControls.addOne")
    : t("assets.edit", { assetName: String(asset?.name) });

  return (
    <Modal
      autoFocus={true}
      backdrop="blur"
      isOpen={isModalOpen}
      onOpenChange={onOpenChange}
      placement="top-center"
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader>{title}</ModalHeader>
            <EditModalForm
              isSaveDisabled={!canSave}
              onClose={onClose}
              onSave={async () => {
                invariant(asset, "Asset must be defined.");
                await onSave({
                  ...asset,
                  name,
                  provider,
                  type,
                  valueCents: Dollars.toCents(value),
                });
              }}
              onSaveError={() =>
                addToast({
                  color: "danger",
                  description: t("error.api.errorBody"),
                  title: t("error.api.errorTitle"),
                })
              }
            >
              <ModalBody>
                <Input
                  autoFocus={true}
                  label={t("assets.columns.name")}
                  onValueChange={setName}
                  value={name}
                />
                <Select
                  disallowEmptySelection={true}
                  label={t("assets.columns.type")}
                  onSelectionChange={(keys) => {
                    const { currentKey } = keys;
                    setType(assetTypeSchema.parse(currentKey));
                  }}
                  selectedKeys={[type]}
                >
                  {AssetTypeKeys.map((typeKey) => (
                    <SelectItem key={typeKey}>
                      {t(`assets.types.${typeKey}`, {
                        plural: "no",
                      })}
                    </SelectItem>
                  ))}
                </Select>
                <SelectProvider
                  label={t("assets.columns.provider")}
                  onChange={(p) => setProvider(p.id)}
                  value={provider}
                />
                <NumberInput
                  formatOptions={{
                    currency: "USD",
                    maximumFractionDigits: 2,
                    minimumFractionDigits: 0,
                    style: "currency",
                  }}
                  label={t("assets.columns.value")}
                  minValue={0}
                  onValueChange={setValue}
                  value={value}
                />
              </ModalBody>
            </EditModalForm>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};
