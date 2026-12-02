import { getExtensionServiceId } from './catalog';
import type {
  BaseCategory,
  DecorFilterCategory,
  QuoteSelection,
  ShapeId,
} from './types';

export type ExtensionCategory = Extract<
  BaseCategory,
  'softgel' | 'acrilico' | 'polygel'
>;

export interface QuoteState extends QuoteSelection {
  activeTab: BaseCategory;
  categoryLengths: Record<ExtensionCategory, number>;
  decorFilter: DecorFilterCategory;
  selectedDate: string | null;
  selectedTime: string | null;
  clientName: string;
  clientPhone: string;
}

export type QuoteAction =
  | { type: 'SELECT_SHAPE'; shapeId: ShapeId }
  | { type: 'SWITCH_BASE_TAB'; tab: BaseCategory }
  | { type: 'TOGGLE_BASE_SERVICE'; serviceId: string }
  | { type: 'ADJUST_EXTENSION_LENGTH'; category: ExtensionCategory; delta: number }
  | { type: 'SELECT_RETIRO'; retiroId: string }
  | { type: 'CHANGE_DECOR_COUNT'; decorId: string; delta: number }
  | { type: 'CLEAR_DECORATIONS' }
  | { type: 'SET_DECOR_FILTER'; filter: DecorFilterCategory }
  | { type: 'SELECT_DATE'; date: string }
  | { type: 'SELECT_TIME'; time: string }
  | { type: 'SET_CLIENT_NAME'; name: string }
  | { type: 'SET_CLIENT_PHONE'; phone: string }
  | { type: 'RESET_ALL' };

export const INITIAL_QUOTE_STATE: QuoteState = {
  shapeId: null,
  activeTab: 'natural',
  baseId: null,
  categoryLengths: {
    softgel: 1,
    acrilico: 1,
    polygel: 1,
  },
  retiroId: 'RET-000',
  decorations: {},
  decorFilter: 'all',
  selectedDate: null,
  selectedTime: null,
  clientName: '',
  clientPhone: '',
};

function syncLengthsForServiceId(
  current: Record<ExtensionCategory, number>,
  serviceId: string
): Record<ExtensionCategory, number> {
  if (!serviceId.startsWith('EXT-')) return current;
  const num = parseInt(serviceId.split('-')[1], 10);
  if (num >= 1 && num <= 8) {
    return { ...current, softgel: num };
  }
  if (num >= 9 && num <= 16) {
    return { ...current, acrilico: num - 8 };
  }
  if (num >= 17 && num <= 24) {
    return { ...current, polygel: num - 16 };
  }
  return current;
}

export function quoteReducer(state: QuoteState, action: QuoteAction): QuoteState {
  switch (action.type) {
    case 'SELECT_SHAPE':
      return {
        ...state,
        shapeId: state.shapeId === action.shapeId ? null : action.shapeId,
      };

    case 'SWITCH_BASE_TAB':
      // Never auto-select a service when browsing tabs
      return {
        ...state,
        activeTab: action.tab,
      };

    case 'TOGGLE_BASE_SERVICE': {
      if (state.baseId === action.serviceId) {
        return {
          ...state,
          baseId: null,
        };
      }
      return {
        ...state,
        baseId: action.serviceId,
        categoryLengths: syncLengthsForServiceId(
          state.categoryLengths,
          action.serviceId
        ),
      };
    }

    case 'ADJUST_EXTENSION_LENGTH': {
      const currentLen = state.categoryLengths[action.category] || 1;
      const nextLen = Math.max(1, Math.min(8, currentLen + action.delta));
      const nextServiceId = getExtensionServiceId(action.category, nextLen);
      return {
        ...state,
        baseId: nextServiceId,
        categoryLengths: {
          ...state.categoryLengths,
          [action.category]: nextLen,
        },
      };
    }

    case 'SELECT_RETIRO':
      return {
        ...state,
        retiroId: action.retiroId,
      };

    case 'CHANGE_DECOR_COUNT': {
      const prev = state.decorations[action.decorId] || 0;
      const next = Math.max(0, prev + action.delta);
      const nextDecorations = { ...state.decorations };
      if (next === 0) {
        delete nextDecorations[action.decorId];
      } else {
        nextDecorations[action.decorId] = next;
      }
      return {
        ...state,
        decorations: nextDecorations,
      };
    }

    case 'CLEAR_DECORATIONS':
      return {
        ...state,
        decorations: {},
      };

    case 'SET_DECOR_FILTER':
      return {
        ...state,
        decorFilter: action.filter,
      };

    case 'SELECT_DATE':
      return {
        ...state,
        selectedDate: action.date,
        selectedTime:
          state.selectedDate === action.date ? state.selectedTime : null,
      };

    case 'SELECT_TIME':
      return {
        ...state,
        selectedTime: action.time,
      };

    case 'SET_CLIENT_NAME':
      return {
        ...state,
        clientName: action.name,
      };

    case 'SET_CLIENT_PHONE':
      return {
        ...state,
        clientPhone: action.phone,
      };

    case 'RESET_ALL':
      return {
        ...INITIAL_QUOTE_STATE,
        categoryLengths: { ...INITIAL_QUOTE_STATE.categoryLengths },
        decorations: {},
      };

    default:
      return state;
  }
}
