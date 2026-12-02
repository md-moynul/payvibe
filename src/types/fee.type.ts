export interface IFeeSettings {
  depositFeeRate: number;
  withdrawalFeeRate: number;
  transferFeeRate: number;
  isDefault: boolean;
  updatedAt: string | null;
  updatedById: string;
  updatedByName: string;
  updatedByEmail: string;
}

export interface IFeeHistoryEntry {
  id: string;
  previousRates: {
    depositFeeRate: number;
    withdrawalFeeRate: number;
    transferFeeRate: number;
  };
  newRates: {
    depositFeeRate: number;
    withdrawalFeeRate: number;
    transferFeeRate: number;
  };
  reason?: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  createdAt: string;
}

export interface IUpdateFeeSettingsPayload {
  depositFeeRate: number;
  withdrawalFeeRate: number;
  transferFeeRate: number;
  reason?: string;
}

export interface IAdminFeeSettingsResponse {
  success: boolean;
  message: string;
  data: {
    settings: IFeeSettings;
    history: IFeeHistoryEntry[];
  };
}

export interface IPublicFeeSettingsResponse {
  success: boolean;
  message: string;
  data: {
    depositFeeRate: number;
    withdrawalFeeRate: number;
    transferFeeRate: number;
    updatedAt: string | null;
  };
}
