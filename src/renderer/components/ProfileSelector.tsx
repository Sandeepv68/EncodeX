/**
 * @fileoverview Profile selector with search and grouped categories.
 * Uses MUI Autocomplete for type-to-search across all profiles.
 * Shows built-in and user-created conversion profiles organized by category.
 * Selecting a profile applies it to the conversion store.
 */

import { useMemo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Autocomplete, InputAdornment, Stack, Typography, Grow } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
  faCheck,
  faChevronDown,
  faPlus,
  faGlobe,
  faMobileScreen,
  faFilm,
  faClapperboard,
  faSatelliteDish,
  faMusic,
  faImage,
  faCode,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import type { ConversionProfile, ProfileCategory } from '../../shared/types';
import type { AutocompleteRenderGroupParams } from '@mui/material/Autocomplete';
import { CATEGORY_ORDER, PROFILE_CATEGORIES } from '../../shared/profiles/categories';
import { recordAnalyticsEvent } from '../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../shared/analytics/events';
import { useProfileStore } from '../stores/profileStore';
import { notify } from '../utils/notify';
import { highlightSegments } from '../utils/string-utils';
import type { ProfileSelectorProps } from './types';
import ProfileIcon from './ProfileIcon';
import ProfileBadge from './ProfileBadge';
import {
  HighlightMark,
  OptionContent,
  OptionDescription,
  OptionItem,
  ActiveCheck,
  DeleteIcon,
  GroupHeader,
  GroupIcon,
  CreateNewCard,
  CreateNewIcon,
  PopupIcon,
  GroupList,
  SearchTextField,
  SelectorAutocompleteBox,
  SelectorFullWidthBox,
  ActiveProfileRow,
  DropdownPaper,
} from '../styles/ProfileSelector.styles';
import ConfirmDialog from './ConfirmDialog';

const HIDDEN_PROFILE_IDS = new Set(['null-output', 'custom-ffmpeg']);

const CATEGORY_ICONS: Record<ProfileCategory, IconDefinition> = {
  'web-social': faGlobe,
  devices: faMobileScreen,
  video: faFilm,
  professional: faClapperboard,
  streaming: faSatelliteDish,
  audio: faMusic,
  images: faImage,
  advanced: faCode,
};

const LABEL_TO_CATEGORY: Record<string, ProfileCategory> = {};
for (const cat of CATEGORY_ORDER) {
  LABEL_TO_CATEGORY[PROFILE_CATEGORIES[cat].label] = cat;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightSegments(text, query).map((segment, index) =>
        segment.highlight ? <HighlightMark key={index}>{segment.text}</HighlightMark> : segment.text,
      )}
    </>
  );
}

/**
 * Renders the conversion profile picker with search, grouped categories, and profile management actions.
 *
 * Supports selecting/applying a profile, clearing the active profile, creating a custom profile, and deleting custom profiles.
 */
export default function ProfileSelector({ onCreateNew, onApplyProfile, testId }: ProfileSelectorProps) {
  const { t } = useTranslation();
  const profiles = useProfileStore((s) => s.profiles);
  const applyProfileToConversionStore = useProfileStore((s) => s.applyProfileToConversionStore);
  const deleteCustomProfile = useProfileStore((s) => s.deleteCustomProfile);

  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingProfile, setDeletingProfile] = useState<ConversionProfile | null>(null);

  // MUI's `groupBy` renders one header per *run* of equal keys, so options must
  // be sorted by that key for the categories to appear as single blocks. Left in
  // store order, an "Audio" profile between two "Video" profiles produces the
  // "Video / Audio / Video" interleaving that MUI warns about - and, more to the
  // point, renders three headers where the user expects two.
  const visibleProfiles = useMemo(
    () =>
      profiles
        .filter((p) => !HIDDEN_PROFILE_IDS.has(p.id))
        .map((profile, index) => ({
          profile,
          // An unlisted category sorts last rather than first: `indexOf` reports
          // -1 for unknown keys, which would otherwise hoist them above
          // "Web & Social" and defeat the ordering the category table defines.
          rank: CATEGORY_ORDER.indexOf(profile.category) === -1 ? CATEGORY_ORDER.length : CATEGORY_ORDER.indexOf(profile.category),
          index,
        }))
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .map((entry) => entry.profile),
    [profiles],
  );

  const activeProfile = useMemo(() => profiles.find((p) => p.id === activeProfileId) ?? null, [profiles, activeProfileId]);

  const getOptionLabel = useCallback(
    (option: ConversionProfile) => (option.description ? `${option.name} — ${option.description}` : option.name),
    [],
  );

  const groupBy = useCallback((option: ConversionProfile) => {
    const meta = PROFILE_CATEGORIES[option.category];
    return meta?.label ?? option.category;
  }, []);

  const renderOption = useCallback(
    (props: React.HTMLAttributes<HTMLLIElement>, option: ConversionProfile) => {
      const isActive = option.id === activeProfileId;
      return (
        <OptionItem {...props} key={option.id}>
          <ProfileIcon name={option.name} />
          <OptionContent>
            <Typography variant="body2" noWrap>
              <HighlightText text={option.name} query={searchQuery} />
            </Typography>
            {option.description && (
              <OptionDescription variant="caption" noWrap>
                <HighlightText text={option.description} query={searchQuery} />
              </OptionDescription>
            )}
          </OptionContent>
          {isActive && (
            <ActiveCheck $inlineEndPx={!option.builtin ? 36 : 14}>
              <FontAwesomeIcon icon={faCheck} />
            </ActiveCheck>
          )}
          {!option.builtin && (
            <DeleteIcon
              role="button"
              tabIndex={-1}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setDeletingProfile(option);
              }}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  setDeletingProfile(option);
                }
              }}
            >
              <FontAwesomeIcon icon={faTrashCan} />
            </DeleteIcon>
          )}
        </OptionItem>
      );
    },
    [activeProfileId, searchQuery],
  );

  const renderGroup = useCallback((params: AutocompleteRenderGroupParams) => {
    const cat = LABEL_TO_CATEGORY[params.group];
    const icon = cat ? CATEGORY_ICONS[cat] : null;
    return (
      <li key={params.key}>
        <GroupHeader>
          {icon && (
            <GroupIcon>
              <FontAwesomeIcon icon={icon} />
            </GroupIcon>
          )}
          {params.group}
        </GroupHeader>
        <GroupList>{params.children}</GroupList>
      </li>
    );
  }, []);

  const handleChange = useCallback(
    (_: React.SyntheticEvent, value: ConversionProfile | null) => {
      if (value) {
        setActiveProfileId(value.id);
        try {
          const apply = onApplyProfile ?? applyProfileToConversionStore;
          apply(value);
        } catch (err) {
          console.error('Failed to apply profile:', err);
        }
      }
    },
    [onApplyProfile, applyProfileToConversionStore],
  );

  const dropdownPaper = useCallback(
    (props: React.HTMLAttributes<HTMLDivElement>) => (
      <DropdownPaper {...props}>
        {props.children}
        {onCreateNew && (
          <CreateNewCard
            role="button"
            tabIndex={-1}
            onMouseDown={(e: React.MouseEvent) => {
              // MUI Autocomplete swallows the click that follows this mousedown
              // (it treats the card as part of the popup's dismiss handling), so
              // trigger the action here to guarantee the dialog opens.
              e.preventDefault();
              e.stopPropagation();
              onCreateNew();
            }}
            onClick={onCreateNew}
            onKeyDown={(e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onCreateNew();
              }
            }}
          >
            <CreateNewIcon>
              <FontAwesomeIcon icon={faPlus} />
            </CreateNewIcon>
            {t('profiles.createCustom')}
          </CreateNewCard>
        )}
      </DropdownPaper>
    ),
    [onCreateNew, t],
  );

  const filterOptions = useCallback((options: ConversionProfile[], state: { inputValue: string }) => {
    const query = state.inputValue.toLowerCase();
    if (!query) return options;
    return options.filter((p) => p.name.toLowerCase().includes(query) || (p.description && p.description.toLowerCase().includes(query)));
  }, []);

  return (
    <Stack spacing={0.5}>
      {!activeProfile ? (
        <Grow in timeout={350}>
          <SelectorAutocompleteBox>
            <Autocomplete
              key={activeProfileId ?? 'none'}
              fullWidth
              size="small"
              disableClearable
              data-testid={testId ?? 'profile-selector'}
              options={visibleProfiles}
              getOptionLabel={getOptionLabel}
              groupBy={groupBy}
              value={activeProfile ?? undefined}
              onChange={handleChange}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onInputChange={(_, value) => setSearchQuery(value)}
              renderOption={renderOption}
              renderGroup={renderGroup}
              filterOptions={filterOptions}
              slots={{ paper: dropdownPaper }}
              popupIcon={
                <PopupIcon>
                  <FontAwesomeIcon icon={faChevronDown} />
                </PopupIcon>
              }
              renderInput={(params) => (
                <SearchTextField
                  {...params}
                  placeholder={t('profiles.searchPlaceholder')}
                  slotProps={{
                    ...params.slotProps,
                    input: {
                      ...params.slotProps.input,
                      startAdornment: (
                        <InputAdornment position="start">
                          <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              )}
            />
          </SelectorAutocompleteBox>
        </Grow>
      ) : (
        <ActiveProfileRow>
          <Grow in timeout={350}>
            <SelectorFullWidthBox>
              <ProfileBadge
                profile={activeProfile}
                onClear={() => {
                  recordAnalyticsEvent(createAnalyticsEvent('profile_reset', { category: activeProfile.category }));
                  setActiveProfileId(null);
                }}
              />
            </SelectorFullWidthBox>
          </Grow>
        </ActiveProfileRow>
      )}
      <ConfirmDialog
        open={!!deletingProfile}
        title={t('profiles.deleteTitle')}
        message={t('profiles.deleteMessage', { name: deletingProfile?.name ?? '' })}
        confirmLabel={t('profiles.deleteConfirm')}
        cancelLabel={t('profiles.cancel')}
        onClose={() => setDeletingProfile(null)}
        onConfirm={() => {
          if (deletingProfile) {
            const name = deletingProfile.name;
            deleteCustomProfile(deletingProfile.id);
            if (deletingProfile.id === activeProfileId) setActiveProfileId(null);
            setDeletingProfile(null);
            notify.success('profiles.deleted', { values: { name } });
          }
        }}
      />
    </Stack>
  );
}
