import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Check,
  Trash2,
  RefreshCw,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Loader2,
  ZoomIn,
  Upload,
  Copy,
  Gift,
  Dices,
  Scissors,
} from 'lucide-react';
import {
  AdminSpritePoseKey,
  CharacterVariantPoolRow,
  CharacterVariantSlotItem,
  CloudSharedCharacterRecord,
  RedeemCodeRecord,
  RedeemRewardType,
  approvePendingCharacterInCloudPool,
  approveVariantSlotInPoolForAdmin,
  createRedeemCodeForAdmin,
  deleteEntireCharacterFromVariantPoolForAdmin,
  deleteRedeemCodeForAdmin,
  deleteVariantSlotFromPoolForAdmin,
  evaluateChibiSpriteQualityScore,
  fetchAllCharacterVariantPoolsForAdmin,
  fetchAllRedeemCodesForAdmin,
  fetchPendingCharactersForAdmin,
  generateRandom8CharRedeemCode,
  isUnlimitedRedeemMaxUses,
  rejectAndDeleteCharacterFromCloudPool,
  replaceVariantSlotInPoolForAdmin,
  saveVariantToCharacterVariantPool,
  togglePinVariantSlotForAdmin,
  updateCharacterVariantPoolMetaForAdmin,
  updateSingleCharacterSpriteForAdmin,
} from '../services/cloudService';
import { SpriteImageEditorModal } from './SpriteImageEditorModal';
import { useI18n, getLocalizedAdminRedeemCopy } from '../i18n';
import {
  LUNA_VOICE_PACK,
  OFFICIAL_ORIGINAL_CHARACTERS,
  saveCharacterVersionToPool,
} from '../services/characterCachePoolService';
import {
  processDirectOriginalImageToSprites,
  slice2x2GridAndProcessQuadrants,
} from '../services/aiService';

interface AdminModerationModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onNotifyBubble?: (msg: string) => void;
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
  backgroundSize: '14px 14px',
  backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
  backgroundColor: '#f8fafc',
};

export const AdminModerationModal: React.FC<AdminModerationModalProps> = ({
  isOpen,
  isAdmin,
  onClose,
  onNotifyBubble,
}) => {
  const { lang } = useI18n();
  const adminRedeemCopy = getLocalizedAdminRedeemCopy(lang);

  const [activeTab, setActiveTab] = useState<
    'variant_pool' | 'redeem_codes' | 'legacy_pending'
  >('variant_pool');

  // `public.character_variant_pool` 3 圖槽位清單
  const [variantPools, setVariantPools] = useState<CharacterVariantPoolRow[]>(
    []
  );
  const [pendingList, setPendingList] = useState<CloudSharedCharacterRecord[]>(
    []
  );
  // `public.redeem_codes` 站長親友禮包兌換碼清單與表單狀態
  const [redeemCodesList, setRedeemCodesList] = useState<RedeemCodeRecord[]>(
    []
  );
  const [redeemPresetType, setRedeemPresetType] =
    useState<RedeemRewardType>('vip_30d');
  const [customRedeemCode, setCustomRedeemCode] = useState<string>('');
  const [customBonusTickets, setCustomBonusTickets] = useState<number>(2);
  const [customBonusFish, setCustomBonusFish] = useState<number>(150);
  const [customMaxUses, setCustomMaxUses] = useState<number>(1);
  const [isUnlimitedMaxUses, setIsUnlimitedMaxUses] = useState<boolean>(false);
  const [customExpiresDate, setCustomExpiresDate] = useState<string>('');
  const [customRedeemNote, setCustomRedeemNote] = useState<string>('');
  const [isCreatingRedeemCode, setIsCreatingRedeemCode] =
    useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // 搜尋與篩選
  const [searchQuery, setSearchQuery] = useState('');

  // 編輯角色名稱與個性草稿
  const [editedPoolDisplayNames, setEditedPoolDisplayNames] = useState<
    Record<string, string>
  >({});
  const [editedPoolPersonalities, setEditedPoolPersonalities] = useState<
    Record<string, string>
  >({});

  // 舊版佇列微調欄位
  const [editedNormalizedNames, setEditedNormalizedNames] = useState<
    Record<string, string>
  >({});
  const [editedDisplayNames, setEditedDisplayNames] = useState<
    Record<string, string>
  >({});
  const [expandedLinesIds, setExpandedLinesIds] = useState<
    Record<string, boolean>
  >({});
  const [zoomedSprite, setZoomedSprite] = useState<{
    title: string;
    src: string;
    onEdit?: () => void;
  } | null>(null);

  // 單張動作圖精修與雲端覆蓋編輯器狀態
  const [editingSpriteTarget, setEditingSpriteTarget] = useState<{
    source: 'variant_pool' | 'pending_queue';
    poseKey: AdminSpritePoseKey;
    poseLabel: string;
    title: string;
    src: string;
    variantRow?: CharacterVariantPoolRow;
    slotIndex?: number;
    pendingRecord?: CloudSharedCharacterRecord;
  } | null>(null);
  const [isSavingEditedSprite, setIsSavingEditedSprite] = useState(false);

  // 手動上傳替換特定槽位 (Slot 1 / Slot 2 / Slot 3)
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<{
    row: CharacterVariantPoolRow;
    slotIndex: number;
    mode: 'single' | 'grid2x2';
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const loadAllAdminData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [variantRes, pendingRes, redeemRes] = await Promise.all([
        fetchAllCharacterVariantPoolsForAdmin(),
        fetchPendingCharactersForAdmin(),
        fetchAllRedeemCodesForAdmin(),
      ]);

      setVariantPools(variantRes.items);
      setPendingList(pendingRes.items);
      setRedeemCodesList(redeemRes.items);
      setSupabaseError(variantRes.supabaseError || pendingRes.supabaseError);

      const poolNameDrafts: Record<string, string> = {};
      const poolPersonaDrafts: Record<string, string> = {};
      for (const row of variantRes.items) {
        poolNameDrafts[row.character_key] = row.display_name;
        poolPersonaDrafts[row.character_key] = row.personality;
      }
      setEditedPoolDisplayNames((prev) => ({ ...poolNameDrafts, ...prev }));
      setEditedPoolPersonalities((prev) => ({ ...poolPersonaDrafts, ...prev }));

      const normDrafts: Record<string, string> = {};
      const nameDrafts: Record<string, string> = {};
      for (const item of pendingRes.items) {
        normDrafts[item.id] = item.normalized_name;
        nameDrafts[item.id] = item.character_name;
      }
      setEditedNormalizedNames((prev) => ({ ...normDrafts, ...prev }));
      setEditedDisplayNames((prev) => ({ ...nameDrafts, ...prev }));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && isAdmin) {
      loadAllAdminData();
    }
  }, [isOpen, isAdmin, loadAllAdminData]);

  if (!isOpen || !isAdmin) return null;

  // =========================================================================
  // 【一、`character_variant_pool` 3 圖槽位管理操作】
  // =========================================================================

  // 1. 站長手動剔除/拒絕畫壞的單一槽位圖（連同 Storage .webp 圖檔一併清除）
  const handleDeleteVariantSlot = async (
    row: CharacterVariantPoolRow,
    slotItem: CharacterVariantSlotItem,
    slotIndex: number
  ) => {
    const busyKey = `${row.character_key}_slot_${slotIndex}`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      const res = await deleteVariantSlotFromPoolForAdmin(row, slotItem.id);
      await loadAllAdminData();
      const remainingCount = res.updatedRow?.variants.length ?? 0;
      const msg = `🗑️ 已拒絕並剔除【${row.display_name}】的 Slot ${slotIndex + 1}（已從 Storage 清除 ${res.deletedFilesCount} 張圖片，目前存量 ${remainingCount}/3 張）！`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // 1B. 站長一鍵審核通過特定槽位（轉為 status = 'approved' / is_approved = true，正式開放進入公開雲端快取池）
  const handleApproveVariantSlot = async (
    row: CharacterVariantPoolRow,
    slotItem: CharacterVariantSlotItem,
    slotIndex: number
  ) => {
    const busyKey = `${row.character_key}_approve_${slotIndex}`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      await approveVariantSlotInPoolForAdmin(row, slotItem.id);
      await saveCharacterVersionToPool({
        characterName: row.display_name,
        sourceWork: slotItem.sourceWork || '',
        personalityTag: row.personality,
        userTitle: slotItem.userTitle || '夥伴',
        appearanceFeaturesZh: slotItem.appearanceFeaturesZh || '',
        appearancePrompt: slotItem.appearancePrompt || '',
        sprites: slotItem.sprites,
        voicePack: slotItem.voicePack || row.dialogues,
        status: 'approved',
        is_approved: true,
        fromCachePool: true,
      });
      await loadAllAdminData();
      const msg = `✅ 審核通過！【${row.display_name}】Slot ${slotIndex + 1} 已轉為 approved 並正式開放進入公開雲端快取池！`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // 2. 站長釘選/取消釘選某槽位（保護優質圖不被自動淘汰）
  const handleTogglePinSlot = async (
    row: CharacterVariantPoolRow,
    slotItem: CharacterVariantSlotItem,
    slotIndex: number
  ) => {
    const busyKey = `${row.character_key}_pin_${slotIndex}`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      const res = await togglePinVariantSlotForAdmin(row, slotItem.id);
      setVariantPools((prev) =>
        prev.map((r) =>
          r.character_key === row.character_key ? res.updatedRow : r
        )
      );
      const isNowPinned = !slotItem.pinned;
      showToast(
        isNowPinned
          ? `📌 已釘選保護【${row.display_name}】Slot ${slotIndex + 1}，永久保留不淘汰！`
          : `已取消釘選【${row.display_name}】Slot ${slotIndex + 1}`
      );
    } finally {
      setProcessingId(null);
    }
  };

  // 3. 站長手動上傳去背圖替換或補入 Slot 1 / Slot 2 / Slot 3
  const handleTriggerUploadForSlot = (
    row: CharacterVariantPoolRow,
    slotIndex: number,
    mode: 'single' | 'grid2x2'
  ) => {
    setUploadTargetSlot({ row, slotIndex, mode });
    slotFileInputRef.current?.click();
  };

  const handleSlotFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !uploadTargetSlot) return;

    const { row, slotIndex, mode } = uploadTargetSlot;
    setUploadTargetSlot(null);

    const busyKey = `${row.character_key}_upload_${slotIndex}`;
    setProcessingId(busyKey);

    try {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });

      const processedSprites =
        mode === 'grid2x2'
          ? await slice2x2GridAndProcessQuadrants(rawDataUrl)
          : await processDirectOriginalImageToSprites(rawDataUrl);

      const computedScore = Math.max(
        95,
        await evaluateChibiSpriteQualityScore(processedSprites)
      );

      const res = await replaceVariantSlotInPoolForAdmin({
        row,
        slotIndex,
        newSprites: processedSprites,
        qualityScore: computedScore,
      });

      setVariantPools((prev) =>
        prev.map((r) =>
          r.character_key === row.character_key ? res.updatedRow : r
        )
      );

      const msg = `📤 已成功將新去背圖寫入【${row.display_name}】的 Slot ${slotIndex + 1}（畫質評分 ${computedScore} 分 · 已自動釘選）！`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } catch (err) {
      showToast(
        `⚠️ 上傳替換槽位失敗：${err instanceof Error ? err.message : '圖片處理異常'}`
      );
    } finally {
      setProcessingId(null);
    }
  };

  // 4. 更新角色顯示名稱與個性描述
  const handleSaveCharacterMeta = async (row: CharacterVariantPoolRow) => {
    const busyKey = `${row.character_key}_meta`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      const nextName =
        (editedPoolDisplayNames[row.character_key] ?? row.display_name).trim() ||
        row.display_name;
      const nextPersona =
        (editedPoolPersonalities[row.character_key] ?? row.personality).trim() ||
        row.personality;

      const res = await updateCharacterVariantPoolMetaForAdmin(
        row,
        nextName,
        nextPersona
      );
      setVariantPools((prev) =>
        prev.map((r) =>
          r.character_key === row.character_key ? res.updatedRow : r
        )
      );
      showToast(`✅ 已更新【${nextName}】的角色名稱與個性設定！`);
    } finally {
      setProcessingId(null);
    }
  };

  // 5. 刪除整隻角色的 3 圖池紀錄
  const handleDeleteEntireCharacterRow = async (
    row: CharacterVariantPoolRow
  ) => {
    const busyKey = `${row.character_key}_delete_all`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      const res = await deleteEntireCharacterFromVariantPoolForAdmin(row);
      setVariantPools((prev) =>
        prev.filter((r) => r.character_key !== row.character_key)
      );
      const msg = `🗑️ 已徹底刪除【${row.display_name} (${row.character_key})】及雲端 ${res.deletedFilesCount} 張圖檔！`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // 6. 建立測試角色槽位方便站長即時預覽測試
  const handleCreateDemoVariantSlot = async () => {
    if (processingId) return;
    setProcessingId('demo-seed');
    try {
      const sampleOc = OFFICIAL_ORIGINAL_CHARACTERS[0];
      const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
        <circle cx="128" cy="134" r="78" fill="#ffe4e6" stroke="#fb7185" stroke-width="6"/>
        <circle cx="102" cy="126" r="10" fill="#be123c"/>
        <circle cx="154" cy="126" r="10" fill="#be123c"/>
        <path d="M110 156 Q128 172 146 156" fill="none" stroke="#be123c" stroke-width="6" stroke-linecap="round"/>
      </svg>`;
      const demoDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;

      await saveVariantToCharacterVariantPool({
        characterName: '芙莉蓮',
        sourceWork: '葬送的芙莉蓮',
        personality: '冷靜慵懶、嗜睡魔法使',
        userTitle: '欣梅爾',
        appearanceFeaturesZh: '純白雙馬尾長髮、精靈長耳、白金魔法使披肩與法杖',
        appearancePrompt: 'Frieren chibi mage',
        sprites: {
          idle: demoDataUrl,
          happy: demoDataUrl,
          angry: demoDataUrl,
          panic: demoDataUrl,
        },
        dialogues: sampleOc.voicePack || LUNA_VOICE_PACK,
        qualityScore: 91,
        status: 'pending',
        isApproved: false,
      });

      await loadAllAdminData();
      showToast('🧪 已在 character_variant_pool 寫入 1 個待審核 (pending) 測試角色造型槽位！');
    } finally {
      setProcessingId(null);
    }
  };

  // =========================================================================
  // 【二、待審核佇列 (`shared_character_pool` ＆ `character_variant_pool` pending) 一鍵審核通過／拒絕刪除】
  // =========================================================================
  const handleApprove = async (record: CloudSharedCharacterRecord) => {
    if (processingId) return;
    setProcessingId(record.id);
    try {
      const targetNormalized =
        (editedNormalizedNames[record.id] ?? record.normalized_name).trim() ||
        record.normalized_name;
      const targetDisplay =
        (editedDisplayNames[record.id] ?? record.character_name).trim() ||
        targetNormalized;

      // approvePendingCharacterInCloudPool 會同步將 shared_character_pool 與 character_variant_pool 轉為 status = 'approved' / is_approved = true
      const res = await approvePendingCharacterInCloudPool(
        record,
        targetNormalized,
        targetDisplay
      );

      await saveCharacterVersionToPool({
        characterName: targetDisplay,
        sourceWork: record.source_work,
        personalityTag: record.personality_tag,
        userTitle: record.user_title,
        appearanceFeaturesZh: record.appearance_features_zh,
        appearancePrompt: record.appearance_prompt,
        sprites: record.sprites,
        voicePack: record.voice_pack,
        status: 'approved',
        is_approved: true,
        fromCachePool: true,
      });

      setPendingList((prev) => prev.filter((item) => item.id !== record.id));
      await loadAllAdminData();

      const msg = res.success
        ? `✅ 審核通過！【${targetDisplay}】已轉為 approved 並正式開放進入公開雲端快取池！`
        : `✅ 已審核通過【${targetDisplay}】並開放進入雲端快取池`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectAndDelete = async (record: CloudSharedCharacterRecord) => {
    if (processingId) return;
    setProcessingId(record.id);
    try {
      const res = await rejectAndDeleteCharacterFromCloudPool(record);
      setPendingList((prev) => prev.filter((item) => item.id !== record.id));
      await loadAllAdminData();

      const msg = `🗑️ 已拒絕並刪除【${record.character_name}】（已連同 Storage 清除 ${res.deletedFilesCount} 張圖檔）！`;
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // =========================================================================
  // 【二B、單張動作圖精修編輯並覆蓋回雲端 (Storage + DB + 防快取刷新)】
  // =========================================================================
  const handleSaveEditedAdminSprite = async (result: {
    poseKey: AdminSpritePoseKey;
    pngBlob: Blob;
    dataUrl: string;
  }) => {
    if (!editingSpriteTarget || isSavingEditedSprite) return;
    setIsSavingEditedSprite(true);
    try {
      const target = editingSpriteTarget;
      const res = await updateSingleCharacterSpriteForAdmin({
        source: target.source,
        poseKey: result.poseKey,
        pngBlob: result.pngBlob,
        fallbackDataUrl: result.dataUrl,
        variantRow: target.variantRow,
        slotIndex: target.slotIndex,
        pendingRecord: target.pendingRecord,
      });

      if (res.updatedVariantRow) {
        setVariantPools((prev) =>
          prev.map((item) =>
            item.character_key === res.updatedVariantRow!.character_key
              ? res.updatedVariantRow!
              : item
          )
        );
      }

      if (res.updatedPendingRecord) {
        setPendingList((prev) =>
          prev.map((item) =>
            item.id === res.updatedPendingRecord!.id
              ? res.updatedPendingRecord!
              : item
          )
        );
      }

      setZoomedSprite((prev) =>
        prev && prev.src === target.src
          ? { ...prev, src: res.updatedUrl }
          : prev
      );

      setEditingSpriteTarget(null);
      const statusMsg =
        res.storageSynced && res.dbSynced
          ? `✅ 已儲存並覆蓋雲端【${target.poseLabel}】（評分 ★${res.updatedQualityScore}分）`
          : res.storageSynced
          ? `✅ 圖檔已上傳雲端（同步提醒：${res.error || '請重整確認'}）`
          : `⚠️ 雲端儲存失敗：${res.error || '請確認站長權限與網路'}`;
      showToast(statusMsg);
      onNotifyBubble?.(statusMsg);
    } finally {
      setIsSavingEditedSprite(false);
    }
  };

  // =========================================================================
  // 【三、站長親友禮包兌換碼產碼與管理 (`redeem_codes`)】
  // =========================================================================
  const handleSelectRedeemPreset = (preset: RedeemRewardType) => {
    setRedeemPresetType(preset);
    if (preset === 'vip_30d') {
      setCustomBonusTickets(2);
      setCustomBonusFish(0);
    } else if (preset === 'tickets') {
      setCustomBonusTickets(2);
      setCustomBonusFish(0);
    } else {
      setCustomBonusTickets(0);
      setCustomBonusFish(150);
    }
    // 預設可用次數上限維持 1（保留站長當下手動設定的次數或無限次勾選）
  };

  const applyQuickExpiryDays = (daysFromNow: number | null) => {
    if (daysFromNow === null) {
      setCustomExpiresDate('');
      return;
    }
    const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setCustomExpiresDate(`${yyyy}-${mm}-${dd}`);
  };

  const formatExpiryShortDate = (isoStr: string): string => {
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return isoStr.slice(0, 10);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    } catch {
      return isoStr.slice(0, 10);
    }
  };

  const formatRedeemRewardSummary = (rec: RedeemCodeRecord): string => {
    if (rec.reward_type === 'vip_30d' || rec.vip_days > 0) {
      return adminRedeemCopy.rewardSummaryVip(
        rec.vip_days || 30,
        rec.bonus_tickets || 0
      );
    }
    if (rec.reward_type === 'tickets' || rec.bonus_tickets > 0) {
      return adminRedeemCopy.rewardSummaryTickets(rec.bonus_tickets || 1);
    }
    return adminRedeemCopy.rewardSummaryFish(rec.bonus_fish || 50);
  };

  const copyTextSafely = async (text: string): Promise<boolean> => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyRedeemShareText = async (rec: RedeemCodeRecord) => {
    const summary = formatRedeemRewardSummary(rec);
    const fullShareText = adminRedeemCopy.shareTemplate(rec.code, summary);
    await copyTextSafely(fullShareText);
    const msg = adminRedeemCopy.copiedToast(rec.code);
    showToast(msg);
    onNotifyBubble?.(msg);
  };

  const handleCreateRedeemCode = async () => {
    if (isCreatingRedeemCode || processingId) return;
    setIsCreatingRedeemCode(true);
    try {
      const targetCode =
        customRedeemCode.replace(/\s+/g, '').toUpperCase() ||
        generateRandom8CharRedeemCode();
      let resolvedExpiresIso: string | null = null;
      if (customExpiresDate.trim()) {
        const expDate = new Date(`${customExpiresDate.trim()}T23:59:59`);
        if (!Number.isNaN(expDate.getTime())) {
          resolvedExpiresIso = expDate.toISOString();
        }
      }

      const res = await createRedeemCodeForAdmin({
        code: targetCode,
        rewardType: redeemPresetType,
        vipDays: redeemPresetType === 'vip_30d' ? 30 : 0,
        bonusTickets:
          redeemPresetType === 'vip_30d'
            ? 2
            : redeemPresetType === 'tickets'
            ? Math.max(1, customBonusTickets)
            : 0,
        bonusFish:
          redeemPresetType === 'fish' ? Math.max(10, customBonusFish) : 0,
        maxUses: Math.max(1, customMaxUses),
        isUnlimitedUses: isUnlimitedMaxUses,
        expiresAt: resolvedExpiresIso,
        note: customRedeemNote.trim(),
      });

      if (!res.ok || !res.item) {
        showToast(`⚠️ ${res.error || 'Error'}`);
        return;
      }

      setRedeemCodesList((prev) => [
        res.item!,
        ...prev.filter((i) => i.code !== res.item!.code),
      ]);
      setCustomRedeemCode('');
      setCustomRedeemNote('');
      const msg = adminRedeemCopy.createdToast(res.item.code);
      showToast(msg);
      onNotifyBubble?.(msg);
    } finally {
      setIsCreatingRedeemCode(false);
    }
  };

  const handleDeleteRedeemCode = async (rec: RedeemCodeRecord) => {
    const busyKey = `del_code_${rec.code}`;
    if (processingId) return;
    setProcessingId(busyKey);
    try {
      const res = await deleteRedeemCodeForAdmin(rec.code, rec.id);
      if (res.ok) {
        setRedeemCodesList((prev) => prev.filter((i) => i.code !== rec.code));
        showToast(adminRedeemCopy.deletedToast(rec.code));
      } else if (res.error) {
        showToast(`⚠️ ${res.error}`);
      }
    } finally {
      setProcessingId(null);
    }
  };

  const filteredVariantPools = variantPools.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.character_key.toLowerCase().includes(q) ||
      row.display_name.toLowerCase().includes(q) ||
      row.personality.toLowerCase().includes(q)
    );
  });

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-[65] bg-black/85 backdrop-blur-md flex items-center justify-center p-2.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[94%] bg-slate-950 border-2 border-amber-400/70 rounded-3xl flex flex-col text-white shadow-[0_0_50px_rgba(251,191,36,0.3)] overflow-hidden"
      >
        {/* 隱藏的槽位圖片上傳 Input */}
        <input
          ref={slotFileInputRef}
          type="file"
          accept="image/*"
          onChange={handleSlotFileSelected}
          className="hidden"
          style={{ display: 'none' }}
        />

        {/* Top Header */}
        <div className="p-3.5 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-indigo-500/20 border-b border-white/15 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black text-amber-200 truncate">
                🛡️ 站長雲端審核中心 (3 圖隱形快取池管理)
              </h2>
              <p className="text-[10px] text-slate-300 truncate m-0">
                每隻角色最多保留 3 張最佳去背圖 (Slot 1 ~ 3) · 對一般玩家 100% 隱形無感
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={isLoading}
              title="重新整理雲端清單"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 transition"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 三分頁切換列：【🎲 角色 3 圖快取池】 vs 【🎁 親友兌換碼管理】 vs 【📥 待審核佇列】 */}
        <div className="px-3 pt-2.5 pb-2 bg-slate-900/90 border-b border-white/10 flex flex-col gap-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('variant_pool')}
              className={`py-2 px-1.5 rounded-xl text-[10px] font-black border flex items-center justify-center gap-1 transition ${
                activeTab === 'variant_pool'
                  ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <span className="truncate">🎲 角色 3 圖快取池 ({variantPools.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('redeem_codes')}
              className={`py-2 px-1.5 rounded-xl text-[10px] font-black border flex items-center justify-center gap-1 transition ${
                activeTab === 'redeem_codes'
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-lg'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <span className="truncate">
                {adminRedeemCopy.tabLabel(redeemCodesList.length)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('legacy_pending')}
              className={`py-2 px-1.5 rounded-xl text-[10px] font-black border flex items-center justify-center gap-1 transition ${
                activeTab === 'legacy_pending'
                  ? 'bg-pink-500 text-white border-pink-300 shadow-lg'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <span className="truncate">📥 待審核佇列 ({pendingList.length})</span>
            </button>
          </div>

          {activeTab === 'variant_pool' && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 搜尋角色名稱或 character_key（如：芙莉蓮、魯夫、初音）..."
                className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-white/15 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300 select-text"
              />
              <button
                type="button"
                onClick={handleCreateDemoVariantSlot}
                disabled={Boolean(processingId)}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/40 text-[10px] font-bold text-indigo-200 shrink-0 transition"
              >
                + 測試塞入槽位
              </button>
            </div>
          )}
        </div>

        {/* Toast & Error Alerts */}
        {toastMsg && (
          <div className="mx-3 mt-2 px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 text-[11px] font-extrabold shrink-0">
            {toastMsg}
          </div>
        )}

        {supabaseError && (
          <div className="mx-3 mt-2 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-400/40 text-amber-200 text-[10px] leading-snug shrink-0">
            💡 雲端資料表連線提示：{supabaseError}（已同步啟用本地鏡像快取保底）
          </div>
        )}

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto drawer-scroll p-3 space-y-3">
          {isLoading ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-amber-300" />
              <span className="text-xs font-bold">
                正在讀取 Supabase character_variant_pool 3 圖快取池...
              </span>
            </div>
          ) : activeTab === 'variant_pool' ? (
            /* =============================================================== */
            /* 分頁一：【🎲 角色 3 圖快取池 (`character_variant_pool` · Slot 1 / 2 / 3)】 */
            /* =============================================================== */
            filteredVariantPools.length === 0 ? (
              <div className="h-60 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center p-5 text-center space-y-2">
                <div className="text-3xl">🎲</div>
                <div className="text-xs font-black text-amber-200">
                  目前 `character_variant_pool` 尚無符合的角色快取紀錄
                </div>
                <p className="text-[11px] text-slate-400 max-w-[270px] leading-relaxed m-0">
                  每當玩家召喚角色生成新去背圖時，系統會以 `status = 'pending'` 寫入此處待審；只有站長點擊「✅ 審核通過」後才會轉為 `approved` 開放進入公開雲端快取池。
                </p>
              </div>
            ) : (
              filteredVariantPools.map((row) => {
                const filledCount = row.variants.length;
                const approvedSlotCount = row.variants.filter(
                  (v) => v.status === 'approved' && v.is_approved !== false
                ).length;
                const pendingSlotCount = filledCount - approvedSlotCount;
                const currentDisplay =
                  editedPoolDisplayNames[row.character_key] ?? row.display_name;
                const currentPersona =
                  editedPoolPersonalities[row.character_key] ?? row.personality;
                const isExpanded = Boolean(expandedLinesIds[row.character_key]);

                return (
                  <div
                    key={row.character_key}
                    className="p-3 rounded-2xl bg-slate-900/95 border-2 border-white/15 space-y-3 shadow-xl"
                  >
                    {/* 角色標題列：顯示 character_key、已審核/待審核存量 與整筆刪除按鈕 */}
                    <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${
                              approvedSlotCount > 0 && pendingSlotCount === 0
                                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                                : 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                            }`}
                          >
                            {pendingSlotCount > 0
                              ? `⏳ 待審核 ${pendingSlotCount} 張 / ✅ 已開放 ${approvedSlotCount} 張`
                              : `✅ 已審核開放 ${approvedSlotCount}/3 槽位`}
                          </span>
                          <span className="text-xs font-black text-white">
                            {row.display_name}
                          </span>
                          <span className="text-[10px] font-mono text-amber-300 bg-black/40 px-1.5 py-0.5 rounded border border-amber-400/30">
                            key: {row.character_key}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-300 font-semibold">
                          個性設定：{row.personality}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(processingId)}
                        onClick={() => handleDeleteEntireCharacterRow(row)}
                        title="刪除此角色全部 3 圖快取與雲端檔案"
                        className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/40 text-rose-200 text-[10px] font-black flex items-center gap-1 shrink-0 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>整角刪除</span>
                      </button>
                    </div>

                    {/* 3 個圖片槽位（Slot 1 / Slot 2 / Slot 3）並排檢視與管理 */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-200">
                        <span>
                          🖼️ 3 個圖片槽位管理（未審核圖絕不對外公開；站長可一鍵「✅ 審核通過」或「🗑️ 拒絕刪除」）：
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {Array.from(
                          { length: Math.max(3, row.variants.length) },
                          (_, slotIndex) => slotIndex
                        ).map((slotIndex) => {
                          const slotItem = row.variants[slotIndex];
                          const isSlotBusy =
                            processingId ===
                              `${row.character_key}_slot_${slotIndex}` ||
                            processingId ===
                              `${row.character_key}_approve_${slotIndex}` ||
                            processingId ===
                              `${row.character_key}_pin_${slotIndex}` ||
                            processingId ===
                              `${row.character_key}_upload_${slotIndex}`;

                          if (!slotItem) {
                            // 空槽位卡片
                            return (
                              <div
                                key={`empty-slot-${slotIndex}`}
                                className="rounded-2xl border-2 border-dashed border-white/15 bg-slate-950/60 p-2 flex flex-col justify-between items-center text-center min-h-[210px]"
                              >
                                <div className="w-full flex items-center justify-between text-[9px] font-black text-slate-400">
                                  <span>Slot {slotIndex + 1}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                                    空槽位
                                  </span>
                                </div>

                                <div className="my-auto py-3 space-y-1">
                                  <div className="text-xl opacity-50">➕</div>
                                  <div className="text-[9px] text-slate-400 leading-snug">
                                    待新繪製提交審核
                                    <br />
                                    或站長手動上傳補圖
                                  </div>
                                </div>

                                <div className="w-full space-y-1">
                                  <button
                                    type="button"
                                    disabled={Boolean(processingId)}
                                    onClick={() =>
                                      handleTriggerUploadForSlot(
                                        row,
                                        slotIndex,
                                        'grid2x2'
                                      )
                                    }
                                    className="w-full py-1 px-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 text-[9px] font-black flex items-center justify-center gap-1 transition"
                                  >
                                    <Upload className="w-2.5 h-2.5" />
                                    <span>上傳 2x2 四動作</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={Boolean(processingId)}
                                    onClick={() =>
                                      handleTriggerUploadForSlot(
                                        row,
                                        slotIndex,
                                        'single'
                                      )
                                    }
                                    className="w-full py-1 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-[9px] font-bold flex items-center justify-center gap-1 transition"
                                  >
                                    <Upload className="w-2.5 h-2.5" />
                                    <span>上傳單張去背圖</span>
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          // 已填入造型的槽位卡片 (Slot 1 / Slot 2 / Slot 3)
                          const isSlotApproved =
                            slotItem.status === 'approved' &&
                            slotItem.is_approved !== false;
                          const miniPoses: Array<{
                            key: AdminSpritePoseKey;
                            label: string;
                            src: string;
                          }> = [
                            { key: 'idle', label: '坐姿', src: slotItem.sprites.idle },
                            { key: 'happy', label: '開心', src: slotItem.sprites.happy },
                            { key: 'angry', label: '生氣', src: slotItem.sprites.angry },
                            { key: 'panic', label: '驚慌', src: slotItem.sprites.panic },
                          ];

                          return (
                            <div
                              key={slotItem.id}
                              className={`rounded-2xl border-2 p-2 flex flex-col justify-between space-y-1.5 transition ${
                                !isSlotApproved
                                  ? 'border-pink-400/80 bg-pink-500/10'
                                  : slotItem.pinned
                                  ? 'border-amber-400 bg-amber-500/10'
                                  : 'border-emerald-400/45 bg-slate-950/85'
                              }`}
                            >
                              {/* Slot Header: Slot X + 審核狀態 + Quality Score */}
                              <div className="flex items-center justify-between gap-1 flex-wrap">
                                <span className="text-[10px] font-black text-amber-300">
                                  Slot {slotIndex + 1}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[8px] font-black border ${
                                    isSlotApproved
                                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                                      : 'bg-pink-500/30 text-pink-200 border-pink-400/60'
                                  }`}
                                >
                                  {isSlotApproved ? '✅ 已審核公開' : '⏳ 待審核'}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[8px] font-black ${
                                    slotItem.qualityScore >= 88
                                      ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                                      : 'bg-amber-500/30 text-amber-200 border border-amber-400/40'
                                  }`}
                                >
                                  ★ {slotItem.qualityScore}分
                                </span>
                              </div>

                              {/* 2x2 迷你動作預覽網格（點擊圖片放大、點擊 ✂️ 編輯/去背 開啟精修彈窗） */}
                              <div className="grid grid-cols-2 gap-1">
                                {miniPoses.map((pose) => {
                                  const openEditModal = () =>
                                    pose.src &&
                                    setEditingSpriteTarget({
                                      source: 'variant_pool',
                                      poseKey: pose.key,
                                      poseLabel: pose.label,
                                      title: `${row.display_name} [Slot ${slotIndex + 1}] · ${pose.label}`,
                                      src: pose.src,
                                      variantRow: row,
                                      slotIndex,
                                    });
                                  return (
                                    <div
                                      key={pose.key}
                                      className="rounded-lg overflow-hidden border border-white/20 bg-slate-900/90 flex flex-col"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          pose.src &&
                                          setZoomedSprite({
                                            title: `${row.display_name} [Slot ${slotIndex + 1}] - ${pose.label} (★${slotItem.qualityScore}分)`,
                                            src: pose.src,
                                            onEdit: openEditModal,
                                          })
                                        }
                                        className="group relative aspect-square w-full overflow-hidden hover:brightness-105 transition"
                                        title={`點擊放大檢視 ${pose.label}`}
                                      >
                                        <div
                                          style={CHECKERBOARD_STYLE}
                                          className="w-full h-full flex items-center justify-center"
                                        >
                                          {pose.src && (
                                            <img
                                              src={pose.src}
                                              alt={pose.label}
                                              className="w-full h-full object-contain"
                                            />
                                          )}
                                        </div>
                                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-[7px] font-bold text-slate-200 text-center leading-tight py-0.2">
                                          {pose.label}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!pose.src || isSavingEditedSprite}
                                        onClick={openEditModal}
                                        className="w-full py-0.5 px-1 bg-cyan-500/20 hover:bg-cyan-500/35 border-t border-cyan-400/35 text-[7px] font-black text-cyan-200 flex items-center justify-center gap-0.5 disabled:opacity-35"
                                        title={`編輯/去背 ${pose.label}`}
                                      >
                                        <Scissors className="w-2 h-2 shrink-0" />
                                        <span className="truncate">編輯/去背</span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* 槽位操作按鈕列：待審核時顯示一鍵「✅ 審核通過」；並支援釘選保護 / 上傳替換 / 拒絕刪除 */}
                              <div className="space-y-1 pt-0.5">
                                {!isSlotApproved && (
                                  <button
                                    type="button"
                                    disabled={isSlotBusy}
                                    onClick={() =>
                                      handleApproveVariantSlot(
                                        row,
                                        slotItem,
                                        slotIndex
                                      )
                                    }
                                    className="w-full py-1 px-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9px] font-black flex items-center justify-center gap-1 shadow transition"
                                  >
                                    {isSlotBusy ? (
                                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                    ) : (
                                      <Check className="w-2.5 h-2.5" />
                                    )}
                                    <span>✅ 審核通過 (開放快取)</span>
                                  </button>
                                )}

                                <div className="grid grid-cols-2 gap-1">
                                  <button
                                    type="button"
                                    disabled={isSlotBusy}
                                    onClick={() =>
                                      handleTogglePinSlot(
                                        row,
                                        slotItem,
                                        slotIndex
                                      )
                                    }
                                    className={`py-1 px-1 rounded-lg text-[9px] font-black border transition ${
                                      slotItem.pinned
                                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                                        : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
                                    }`}
                                    title="釘選後不會被新生成的造型淘汰"
                                  >
                                    {slotItem.pinned ? '📌 已釘選' : '📌 釘選'}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isSlotBusy}
                                    onClick={() =>
                                      handleTriggerUploadForSlot(
                                        row,
                                        slotIndex,
                                        'grid2x2'
                                      )
                                    }
                                    className="py-1 px-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/40 text-indigo-200 text-[9px] font-black transition"
                                    title="上傳新圖片替換此槽位"
                                  >
                                    📤 替換
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  disabled={isSlotBusy}
                                  onClick={() =>
                                    handleDeleteVariantSlot(
                                      row,
                                      slotItem,
                                      slotIndex
                                    )
                                  }
                                  className="w-full py-1 px-1.5 rounded-lg bg-rose-600/85 hover:bg-rose-500 text-white text-[9px] font-black flex items-center justify-center gap-1 shadow transition"
                                >
                                  {isSlotBusy ? (
                                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-2.5 h-2.5" />
                                  )}
                                  <span>🗑️ 拒絕刪除 (連同圖檔清除)</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 角色名稱與個性快速微調列 */}
                    <div className="p-2 rounded-xl bg-slate-950/90 border border-white/10 space-y-1.5">
                      <div className="grid grid-cols-5 gap-1.5 items-center">
                        <input
                          type="text"
                          value={currentDisplay}
                          onChange={(e) =>
                            setEditedPoolDisplayNames((prev) => ({
                              ...prev,
                              [row.character_key]: e.target.value,
                            }))
                          }
                          placeholder="顯示名稱"
                          className="col-span-2 px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-[10px] font-extrabold text-white focus:outline-none focus:border-amber-300 select-text"
                        />
                        <input
                          type="text"
                          value={currentPersona}
                          onChange={(e) =>
                            setEditedPoolPersonalities((prev) => ({
                              ...prev,
                              [row.character_key]: e.target.value,
                            }))
                          }
                          placeholder="原作性格描述"
                          className="col-span-2 px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-[10px] text-slate-200 focus:outline-none focus:border-amber-300 select-text"
                        />
                        <button
                          type="button"
                          disabled={Boolean(processingId)}
                          onClick={() => handleSaveCharacterMeta(row)}
                          className="col-span-1 py-1 px-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black transition"
                        >
                          儲存
                        </button>
                      </div>

                      {/* 台詞折疊預覽 */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLinesIds((prev) => ({
                            ...prev,
                            [row.character_key]: !prev[row.character_key],
                          }))
                        }
                        className="w-full pt-1 flex items-center justify-between text-[10px] font-bold text-slate-300 hover:text-amber-200 transition"
                      >
                        <span className="truncate pr-2">
                          💬 內建台詞預覽：「
                          {row.dialogues?.idle?.[0] || '無台詞資料'}」
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="pt-1 border-t border-white/10 text-[10px] text-slate-300 space-y-1 leading-relaxed">
                          <div>
                            <b className="text-amber-300">😊 日常：</b>
                            {(row.dialogues?.idle || []).slice(0, 2).join(' / ')}
                          </div>
                          <div>
                            <b className="text-pink-300">❤️ 摸頭：</b>
                            {(row.dialogues?.pet || []).slice(0, 2).join(' / ')}
                          </div>
                          <div>
                            <b className="text-rose-300">💢 戳臉：</b>
                            {(row.dialogues?.poke || []).slice(0, 2).join(' / ')}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )
          ) : activeTab === 'redeem_codes' ? (
            /* =============================================================== */
            /* 分頁二：【🎁 親友兌換碼管理 (`redeem_codes` · 站長一鍵產碼器)】 */
            /* =============================================================== */
            <div className="space-y-3">
              {/* 產碼器卡片 */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/85 via-slate-900 to-amber-950/75 border-2 border-emerald-400/55 space-y-3 shadow-xl">
                <div className="space-y-1">
                  <div className="text-xs font-black text-emerald-200 flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{adminRedeemCopy.sectionTitle}</span>
                  </div>
                  <p className="text-[10px] text-slate-300 leading-relaxed m-0">
                    {adminRedeemCopy.sectionDesc}
                  </p>
                </div>

                {/* 3 個快速預設按鈕 */}
                <div className="space-y-1.5">
                  {(
                    [
                      {
                        key: 'vip_30d' as const,
                        label: adminRedeemCopy.preset1Btn,
                      },
                      {
                        key: 'tickets' as const,
                        label: adminRedeemCopy.preset2Btn,
                      },
                      {
                        key: 'fish' as const,
                        label: adminRedeemCopy.preset3Btn,
                      },
                    ]
                  ).map((preset) => {
                    const active = redeemPresetType === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectRedeemPreset(preset.key)}
                        className={`w-full py-2 px-3 rounded-xl text-[11px] font-black border text-left flex items-center justify-between gap-2 transition ${
                          active
                            ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 text-slate-950 border-amber-200 shadow-lg'
                            : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/15'
                        }`}
                      >
                        <span>{preset.label}</span>
                        {active && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* 自訂序號或隨機 8 碼 */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-amber-200 block">
                    {adminRedeemCopy.codeInputLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customRedeemCode}
                      onChange={(e) =>
                        setCustomRedeemCode(
                          e.target.value.replace(/\s+/g, '').toUpperCase()
                        )
                      }
                      placeholder={adminRedeemCopy.codeInputPlaceholder}
                      maxLength={24}
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-slate-950 border border-amber-300/50 text-xs font-black tracking-wider text-amber-100 placeholder:text-slate-500 uppercase focus:outline-none focus:border-amber-300 select-text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCustomRedeemCode(generateRandom8CharRedeemCode())
                      }
                      className="px-3 py-2 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/50 text-[11px] font-black text-indigo-200 flex items-center gap-1 shrink-0 transition"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>{adminRedeemCopy.random8Btn}</span>
                    </button>
                  </div>
                </div>

                {/* 自訂獎勵數量（召喚券／小魚乾） */}
                {redeemPresetType === 'tickets' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-300 block">
                      {adminRedeemCopy.ticketCountLabel}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={customBonusTickets}
                      onChange={(e) =>
                        setCustomBonusTickets(
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-white/20 text-xs font-black text-pink-200 focus:outline-none focus:border-pink-400 select-text"
                    />
                  </div>
                )}

                {redeemPresetType === 'fish' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-300 block">
                      {adminRedeemCopy.fishCountLabel}
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      step={10}
                      value={customBonusFish}
                      onChange={(e) =>
                        setCustomBonusFish(
                          Math.max(10, Number(e.target.value) || 10)
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-white/20 text-xs font-black text-amber-200 focus:outline-none focus:border-amber-400 select-text"
                    />
                  </div>
                )}

                {/* 可用次數上限 (`max_uses`，預設 1，可自行修改數字或勾選無限次；所有獎勵類型皆適用) */}
                <div className="space-y-1.5 p-2.5 rounded-xl bg-black/30 border border-white/10">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-[10px] font-bold text-emerald-200">
                      {adminRedeemCopy.maxUsesLabel}
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer select-none px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-black text-emerald-200">
                      <input
                        type="checkbox"
                        checked={isUnlimitedMaxUses}
                        onChange={(e) =>
                          setIsUnlimitedMaxUses(e.target.checked)
                        }
                        className="accent-emerald-400 w-3.5 h-3.5 cursor-pointer"
                      />
                      <span>{adminRedeemCopy.unlimitedUsesCheckLabel}</span>
                    </label>
                  </div>

                  {isUnlimitedMaxUses ? (
                    <div className="w-full px-2.5 py-2 rounded-xl bg-emerald-950/70 border border-emerald-400/45 text-xs font-black text-emerald-200">
                      {adminRedeemCopy.unlimitedInputText}
                    </div>
                  ) : (
                    <input
                      type="number"
                      min={1}
                      max={999999}
                      value={customMaxUses}
                      onChange={(e) =>
                        setCustomMaxUses(
                          Math.max(1, Math.floor(Number(e.target.value) || 1))
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-white/20 text-xs font-black text-emerald-200 focus:outline-none focus:border-emerald-400 select-text"
                    />
                  )}
                </div>

                {/* 有效期限（選填，留空為永久有效；所有獎勵類型皆適用） */}
                <div className="space-y-1.5 p-2.5 rounded-xl bg-black/30 border border-white/10">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <label className="text-[10px] font-bold text-sky-200">
                      {adminRedeemCopy.expiresAtLabel}
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyQuickExpiryDays(null)}
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black border transition ${
                          !customExpiresDate
                            ? 'bg-sky-400 text-slate-950 border-sky-200'
                            : 'bg-white/10 text-slate-300 border-white/15 hover:bg-white/20'
                        }`}
                      >
                        {adminRedeemCopy.expiresQuickNone}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickExpiryDays(7)}
                        className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-[9px] font-black text-sky-200 transition"
                      >
                        {adminRedeemCopy.expiresQuick7d}
                      </button>
                      <button
                        type="button"
                        onClick={() => applyQuickExpiryDays(30)}
                        className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-[9px] font-black text-sky-200 transition"
                      >
                        {adminRedeemCopy.expiresQuick30d}
                      </button>
                    </div>
                  </div>
                  <input
                    type="date"
                    value={customExpiresDate}
                    onChange={(e) => setCustomExpiresDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-white/20 text-xs font-bold text-sky-100 focus:outline-none focus:border-sky-400 select-text"
                  />
                </div>

                {/* 站長備註欄位 */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-300 block">
                    {adminRedeemCopy.noteLabel}
                  </label>
                  <input
                    type="text"
                    value={customRedeemNote}
                    onChange={(e) => setCustomRedeemNote(e.target.value)}
                    placeholder={adminRedeemCopy.notePlaceholder}
                    maxLength={80}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-white/20 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 select-text"
                  />
                </div>

                {/* 立即產出按鈕 */}
                <button
                  type="button"
                  disabled={isCreatingRedeemCode}
                  onClick={handleCreateRedeemCode}
                  className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-300 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-xl transition"
                >
                  {isCreatingRedeemCode && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>
                    {isCreatingRedeemCode
                      ? adminRedeemCopy.creatingBtn
                      : adminRedeemCopy.createBtn}
                  </span>
                </button>
              </div>

              {/* 已建立的兌換碼列表 */}
              <div className="space-y-2">
                <div className="text-xs font-black text-amber-200 px-1">
                  {adminRedeemCopy.listTitle(redeemCodesList.length)}
                </div>

                {redeemCodesList.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center text-xs font-bold text-slate-400">
                    {adminRedeemCopy.emptyList}
                  </div>
                ) : (
                  redeemCodesList.map((rec) => {
                    const isUnlimited = isUnlimitedRedeemMaxUses(rec.max_uses);
                    const isExpired = Boolean(
                      rec.expires_at &&
                        !Number.isNaN(new Date(rec.expires_at).getTime()) &&
                        new Date(rec.expires_at).getTime() < Date.now()
                    );
                    const isExhausted =
                      !isUnlimited && rec.used_count >= rec.max_uses;
                    const isDelBusy = processingId === `del_code_${rec.code}`;
                    return (
                      <div
                        key={rec.id ? String(rec.id) : rec.code}
                        className="p-3 rounded-2xl bg-slate-900/95 border border-white/15 space-y-2 shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/60 font-mono text-xs font-black tracking-wider text-amber-200">
                                {rec.code}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/45 text-[10px] font-black text-indigo-200">
                                {formatRedeemRewardSummary(rec)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                  isExhausted
                                    ? 'bg-slate-800 border-white/15 text-slate-400'
                                    : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                }`}
                              >
                                {isUnlimited
                                  ? adminRedeemCopy.claimedBadgeUnlimited(
                                      rec.used_count
                                    )
                                  : adminRedeemCopy.claimedBadge(
                                      rec.used_count,
                                      rec.max_uses
                                    )}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                  isExpired
                                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                    : 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                                }`}
                              >
                                {!rec.expires_at
                                  ? adminRedeemCopy.expiryBadgePermanent
                                  : isExpired
                                  ? adminRedeemCopy.expiryBadgeExpired(
                                      formatExpiryShortDate(rec.expires_at)
                                    )
                                  : adminRedeemCopy.expiryBadgeUntil(
                                      formatExpiryShortDate(rec.expires_at)
                                    )}
                              </span>
                            </div>
                            {rec.note && (
                              <div className="text-[11px] text-slate-300 font-semibold break-words">
                                📝 {rec.note}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopyRedeemShareText(rec)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-200 text-[11px] font-black flex items-center justify-center gap-1.5 transition"
                          >
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            <span>{adminRedeemCopy.copyShareBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isDelBusy}
                            onClick={() => handleDeleteRedeemCode(rec)}
                            className="py-2 px-3 rounded-xl bg-rose-600/25 hover:bg-rose-600/45 border border-rose-400/45 text-rose-200 text-[11px] font-black flex items-center justify-center gap-1 shrink-0 transition"
                          >
                            {isDelBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>{adminRedeemCopy.deleteBtn}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* 分頁三：【📥 舊版待審核佇列 (`shared_character_pool`)】 */
            /* =============================================================== */
            pendingList.length === 0 ? (
              <div className="h-56 rounded-2xl bg-white/5 border border-white/10 flex flex-col items-center justify-center p-5 text-center space-y-2">
                <div className="text-3xl">✨</div>
                <div className="text-xs font-black text-emerald-300">
                  目前沒有待審核的舊版角色卡片（0 筆 Pending）！
                </div>
              </div>
            ) : (
              pendingList.map((rec) => {
                const isBusy = processingId === rec.id;
                const currentNorm =
                  editedNormalizedNames[rec.id] ?? rec.normalized_name;
                const currentDisplay =
                  editedDisplayNames[rec.id] ?? rec.character_name;
                const poseList: Array<{
                  key: AdminSpritePoseKey;
                  label: string;
                  src: string;
                }> = [
                  { key: 'idle', label: '😊 坐姿', src: rec.sprites.idle },
                  { key: 'happy', label: '🙌 開心', src: rec.sprites.happy },
                  { key: 'angry', label: '💢 生氣', src: rec.sprites.angry },
                  { key: 'panic', label: '🌀 驚慌', src: rec.sprites.panic },
                ];

                return (
                  <div
                    key={rec.id}
                    className="p-3 rounded-2xl bg-slate-900/95 border-2 border-white/15 space-y-2.5 shadow-xl"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[9px] font-black text-amber-200">
                            ⏳ 待審核
                          </span>
                          <span className="text-xs font-black text-white truncate">
                            {rec.character_name}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {poseList.map((pose) => {
                        const openEditModal = () =>
                          pose.src &&
                          setEditingSpriteTarget({
                            source: 'pending_queue',
                            poseKey: pose.key,
                            poseLabel: pose.label,
                            title: `${rec.character_name} · ${pose.label}`,
                            src: pose.src,
                            pendingRecord: rec,
                          });
                        return (
                          <div
                            key={pose.key}
                            className="rounded-xl overflow-hidden border border-white/25 flex flex-col items-center p-1 gap-1 bg-slate-950/60"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                pose.src &&
                                setZoomedSprite({
                                  title: `${rec.character_name} - ${pose.label}`,
                                  src: pose.src,
                                  onEdit: openEditModal,
                                })
                              }
                              className="group relative w-full flex flex-col items-center"
                            >
                              <div
                                style={CHECKERBOARD_STYLE}
                                className="w-full aspect-square rounded-lg flex items-center justify-center overflow-hidden relative"
                              >
                                {pose.src && (
                                  <img
                                    src={pose.src}
                                    alt={pose.label}
                                    className="w-full h-full object-contain"
                                  />
                                )}
                                <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-black/60 text-white flex items-center justify-center opacity-70 group-hover:opacity-100">
                                  <ZoomIn className="w-2.5 h-2.5" />
                                </div>
                              </div>
                              <span className="text-[9px] font-extrabold text-slate-200 mt-1">
                                {pose.label}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={!pose.src || isSavingEditedSprite}
                              onClick={openEditModal}
                              className="w-full py-1 px-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-[8px] font-black text-cyan-200 flex items-center justify-center gap-0.5 transition disabled:opacity-35"
                              title={`編輯/去背 ${pose.label}`}
                            >
                              <Scissors className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">編輯/去背</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={currentNorm}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditedNormalizedNames((prev) => ({
                            ...prev,
                            [rec.id]: val,
                          }));
                          setEditedDisplayNames((prev) => ({
                            ...prev,
                            [rec.id]: val,
                          }));
                        }}
                        placeholder="character_key"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-400/50 text-xs font-extrabold text-white focus:outline-none select-text"
                      />
                      <input
                        type="text"
                        value={currentDisplay}
                        onChange={(e) =>
                          setEditedDisplayNames((prev) => ({
                            ...prev,
                            [rec.id]: e.target.value,
                          }))
                        }
                        placeholder="顯示名稱"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/20 text-xs font-bold text-white focus:outline-none select-text"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(rec)}
                        className="py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1.5 shadow-lg transition"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>✅ 審核通過並轉入 3 圖池</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRejectAndDelete(rec)}
                        className="py-2 px-3 rounded-xl bg-rose-600/90 text-white text-[11px] font-black flex items-center justify-center gap-1.5 shadow-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>🗑️ 退回並徹底刪除</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )
          )}
        </div>

        {/* 單張動作大圖檢視彈窗 */}
        {zoomedSprite && (
          <div
            onClick={() => setZoomedSprite(null)}
            className="absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[300px] bg-slate-900 border-2 border-amber-300 rounded-3xl p-4 space-y-3 text-center shadow-2xl"
            >
              <div className="text-xs font-black text-amber-200">
                {zoomedSprite.title}
              </div>
              <div
                style={CHECKERBOARD_STYLE}
                className="w-full aspect-square rounded-2xl flex items-center justify-center p-3 overflow-hidden border border-white/20"
              >
                <img
                  src={zoomedSprite.src}
                  alt={zoomedSprite.title}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center gap-2">
                {zoomedSprite.onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      const fn = zoomedSprite.onEdit;
                      setZoomedSprite(null);
                      fn?.();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:brightness-110 text-xs font-black text-slate-950 flex items-center justify-center gap-1"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>編輯/去背</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setZoomedSprite(null)}
                  className="flex-1 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black text-white"
                >
                  關閉預覽
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 站長雲端精修與去背編輯彈窗 */}
        {editingSpriteTarget && (
          <SpriteImageEditorModal
            isOpen={Boolean(editingSpriteTarget)}
            mode="admin_cloud_single"
            title={editingSpriteTarget.title}
            subtitle="修整後點擊儲存將自動轉 512×512 PNG 並覆蓋回雲端"
            initialPoseKey={editingSpriteTarget.poseKey}
            singleImageUrl={editingSpriteTarget.src}
            isSavingExternal={isSavingEditedSprite}
            onClose={() => {
              if (!isSavingEditedSprite) setEditingSpriteTarget(null);
            }}
            onSaveSinglePose={handleSaveEditedAdminSprite}
          />
        )}
      </div>
    </div>
  );
};
