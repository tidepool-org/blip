import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import { colors as vizColors } from '@tidepool/viz';
import ArrowForwardRoundedIcon from '@material-ui/icons/ArrowForwardRounded';
import GetAppRoundedIcon from '@material-ui/icons/GetAppRounded';
import { Box, Flex, Label, Link, Text } from 'theme-ui';

import Button from '../elements/Button';
import Icon from '../elements/Icon';
import Pill from '../elements/Pill';
import { Body1, Caption, MediumTitle, Subheading } from '../elements/FontStyles';
import { Dialog, DialogTitle, DialogContent, DialogActions, DIALOG_FULL_SCREEN_QUERY as mobile } from '../elements/Dialog';
import MergeWorkspacesConfirmDialog from './MergeWorkspacesConfirmDialog';
import { selectElementStyleOverrides } from './PatientForm/styles';
import { colors } from '../../themes/baseTheme';
import { clinicPatientTagSchema, clinicSiteSchema, maxClinicPatientTags } from '../../core/clinicUtils';
import { URL_MERGE_WORKSPACES_INFO } from '../../core/constants';
import utils from '../../core/utils';

const toNameOptions = items => utils.sortByLabel((items || []).map(({ name }) => ({ label: name, value: name })), 'label');
const toOption = name => (name ? { label: name, value: name } : null);

const nameError = (schema, name) => {
  try {
    schema.validateSync({ name: name.trim() });
    return null;
  } catch (error) {
    return error.message;
  }
};

// Menus render in a body portal above the dialog (z-index 1310) so the dialog's scrolling content never clips them.
const selectProps = {
  styles: { ...selectElementStyleOverrides, menuPortal: base => ({ ...base, zIndex: 1311 }) },
  isClearable: true,
  menuPortalTarget: document.body,
  menuPosition: 'fixed',
};

const labelStyles = { fontSize: 1, fontWeight: 'medium', color: vizColors.blue50, lineHeight: 1.75 };

const panelStyles = { flex: 1, minWidth: 0, flexDirection: 'column', gap: 2, p: 3, border: 'card', borderRadius: 'default' };

const SectionHeading = ({ number, optional = false, children }) => {
  const { t } = useTranslation();

  return (
    <Flex sx={{ alignItems: 'center', gap: 2 }}>
      <Flex
        aria-hidden="true"
        sx={{
          flexShrink: 0,
          width: '24px',
          height: '24px',
          borderRadius: 'full',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 0,
          fontWeight: 'bold',
          pt: '2px',
          bg: 'indigo00',
          color: 'indigo50',
        }}
      >
        {number}
      </Flex>
      <Subheading sx={{ fontWeight: 'bold', color: 'text.primary' }}>
        {children}
        {optional && <Text as="span" sx={{ fontWeight: 'regular' }}> {t('(optional)')}</Text>}
      </Subheading>
    </Flex>
  );
};

SectionHeading.propTypes = {
  number: PropTypes.number.isRequired,
  optional: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

const MergeWorkspacesDialog = ({
  open,
  onClose,
  workspaces = [],
  onGenerateReport,
  generatingReport = false,
  onMerge,
  merging = false,
}) => {
  const { t } = useTranslation();
  const [sourceId, setSourceId] = useState(null);
  const [targetId, setTargetId] = useState(null);
  const [sourcePatientTag, setSourcePatientTag] = useState(null);
  const [sourcePatientSite, setSourcePatientSite] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const targetClinic = useSelector(state => state.blip.clinics?.[targetId]);
  const sourceTags = useSelector(state => state.blip.clinics?.[sourceId]?.patientTags);

  const handleSourceChange = option => setSourceId(option?.value || null);

  const handleTargetChange = (option) => {
    setTargetId(option?.value || null);
    setSourcePatientTag(null);
    setSourcePatientSite(null);
  };

  const reset = () => {
    handleSourceChange(null);
    handleTargetChange(null);
    setConfirming(false);
  };

  const options = useMemo(
    () => utils.sortByLabel(workspaces.map(({ id, name }) => ({ label: name, value: id })), 'label'),
    [workspaces]
  );

  const tagOptions = useMemo(() => toNameOptions(targetClinic?.patientTags), [targetClinic?.patientTags]);
  const siteOptions = useMemo(() => toNameOptions(targetClinic?.sites), [targetClinic?.sites]);
  const sourceName = options.find(option => option.value === sourceId)?.label;
  const targetName = options.find(option => option.value === targetId)?.label;

  // The merge adds the source workspace's tags to the target's, and a workspace holds a limited number of tags.
  const mergedTagCount = useMemo(
    () => new Set([...(targetClinic?.patientTags || []), ...(sourceTags || [])].map(({ name }) => name)).size,
    [targetClinic?.patientTags, sourceTags]
  );

  const tagLimitMessage = mergedTagCount >= maxClinicPatientTags
    ? t('The merged workspace will already be at the limit of {{max}} tags. Select an existing tag instead.', { max: maxClinicPatientTags })
    : null;

  // New names follow the same rules as the workspace's own tag and site forms.
  const creatableSelectProps = (schema, createBlockedMessage) => ({
    ...selectProps,
    formatCreateLabel: name => t('Create "{{name}}"', { name: name.trim() }),
    isValidNewOption: (name, _value, existing) => !createBlockedMessage && !nameError(schema, name)
      && !existing.some(({ label }) => label.toLowerCase() === name.trim().toLowerCase()),
    noOptionsMessage: ({ inputValue }) => (inputValue && (nameError(schema, inputValue) || createBlockedMessage)) || t('No options'),
  });

  return (
    <>
      <Dialog
        id="mergeWorkspacesDialog"
        aria-labelledby="mergeWorkspacesDialog-title"
        maxWidth="md"
        fullWidth
        disablePortal
        open={open}
        onClose={onClose}
        TransitionProps={{ onExited: reset }}
      >
        <DialogTitle onClose={onClose}>
          <MediumTitle id="mergeWorkspacesDialog-title">{t('Merge Workspaces')}</MediumTitle>
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Body1 sx={{ fontWeight: 'medium' }}>
            {t('Merge two workspaces by moving all patients from a source workspace into a target workspace. Once the merge is complete, the source workspace is permanently deleted.')}&nbsp;
            <Link
              id="merge-workspaces-support-link"
              href={URL_MERGE_WORKSPACES_INFO}
              target="_blank"
              rel="noreferrer noopener"
              sx={{ fontSize: 1, fontWeight: 'medium' }}
            >
              {t('Learn more about how merging works')}
            </Link>
          </Body1>

          <Flex sx={{ flexDirection: 'column', gap: 3 }}>
            <SectionHeading number={1}>{t('Select the workspaces to merge')}</SectionHeading>
            <Flex sx={{ gap: 2, [mobile]: { flexDirection: 'column' } }}>
              <Flex sx={panelStyles}>
                <Flex sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                  <Label htmlFor="merge-workspaces-from" sx={{ ...labelStyles, width: 'auto' }}>{t('Merge from')}</Label>
                  <Pill text={t('Deleted after merge')} label={t('Deleted after merge')} colorPalette={colors.status.declined} />
                </Flex>
                <Select
                  {...selectProps}
                  placeholder={t('Select a source workspace')}
                  name="merge-workspaces-from"
                  inputId="merge-workspaces-from"
                  classNamePrefix="MergeWorkspacesFrom"
                  value={options.find(option => option.value === sourceId) || null}
                  onChange={handleSourceChange}
                  options={options.filter(option => option.value !== targetId)}
                />
                <Caption>
                  {t('Patients from this list will merge into the target workspace. If there are duplicate MRN or site names, the copy from this workspace will be renamed before the merge.')}
                </Caption>
              </Flex>
              <Icon
                aria-hidden="true"
                tabIndex={-1}
                variant="static"
                icon={ArrowForwardRoundedIcon}
                label={t('Merges into')}
                sx={{
                  flexShrink: 0,
                  alignSelf: 'center',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '36px',
                  height: '36px',
                  fontSize: 2,
                  borderRadius: 'full',
                  border: '1px solid',
                  borderColor: 'blueGray10',
                  bg: 'white',
                  color: 'indigo30',
                  pointerEvents: 'none',
                  [mobile]: { transform: 'rotate(90deg)' },
                }}
              />
              <Flex sx={panelStyles}>
                <Flex sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                  <Label htmlFor="merge-workspaces-into" sx={{ ...labelStyles, width: 'auto' }}>{t('Merge into')}</Label>
                  <Pill text={t('Updated Workspace')} label={t('Updated Workspace')} colorPalette={colors.status.pending} />
                </Flex>
                <Select
                  {...selectProps}
                  placeholder={t('Select a target workspace')}
                  name="merge-workspaces-into"
                  inputId="merge-workspaces-into"
                  classNamePrefix="MergeWorkspacesInto"
                  value={options.find(option => option.value === targetId) || null}
                  onChange={handleTargetChange}
                  options={options.filter(option => option.value !== sourceId)}
                />
                <Caption>
                  {t('This will be the updated workspace that now includes patients from the source workspace. The patients, tags and sites that already exist in this workspace will not be changed.')}
                </Caption>
              </Flex>
            </Flex>
          </Flex>

          <Flex sx={{ flexDirection: 'column', gap: 3 }}>
            <SectionHeading number={2} optional>{t('Preview your updated workspace')}</SectionHeading>
            <Flex sx={{ ...panelStyles, flexDirection: 'row', alignItems: 'center', gap: 3, [mobile]: { flexDirection: 'column', alignItems: 'stretch' } }}>
              <Body1 sx={{ flex: 1 }}>
                {t('The merge report lists the patients in both workspaces and any duplicates that the merge would create. If you just want to see duplicates within a single workspace within the merge report, select only one workspace. Downloading the merge report will not start the merge.')}
              </Body1>
              <Button
                id="merge-workspaces-report"
                variant="secondary"
                icon={GetAppRoundedIcon}
                iconPosition="left"
                disabled={!sourceId && !targetId}
                processing={generatingReport}
                // One workspace on its own gets its duplicates report.
                onClick={() => onGenerateReport(targetId ? { targetId, sourceId } : { targetId: sourceId, sourceId: null })}
                sx={{ flexShrink: 0 }}
              >
                {t('Download Merge Report')}
              </Button>
            </Flex>
          </Flex>

          <Flex sx={{ flexDirection: 'column', gap: 3 }}>
            <SectionHeading number={3} optional>{t('Add labels to patients in your source workspace')}</SectionHeading>
            <Flex sx={{ ...panelStyles, gap: 3 }}>
              <Body1>
                {t('Assign a tag, a site, or both to every patient from the source workspace, so they are easy to find after the merge. A new tag or site will be created in the target workspace if it doesn\'t already exist.')}
              </Body1>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 3, [mobile]: { gridTemplateColumns: '1fr' } }}>
                <Box>
                  <Label htmlFor="merge-workspaces-tag" sx={labelStyles}>{t('Tag')}</Label>
                  <CreatableSelect
                    {...creatableSelectProps(clinicPatientTagSchema, tagLimitMessage)}
                    name="merge-workspaces-tag"
                    inputId="merge-workspaces-tag"
                    classNamePrefix="MergeWorkspacesTag"
                    placeholder={t('Select or create a tag')}
                    isDisabled={!sourceId || !targetId}
                    value={toOption(sourcePatientTag)}
                    onChange={option => setSourcePatientTag(option?.value || null)}
                    onCreateOption={name => setSourcePatientTag(name.trim())}
                    options={tagOptions}
                  />
                </Box>
                <Box>
                  <Label htmlFor="merge-workspaces-site" sx={labelStyles}>{t('Site')}</Label>
                  <CreatableSelect
                    {...creatableSelectProps(clinicSiteSchema)}
                    name="merge-workspaces-site"
                    inputId="merge-workspaces-site"
                    classNamePrefix="MergeWorkspacesSite"
                    placeholder={t('Select or create a site')}
                    isDisabled={!sourceId || !targetId}
                    value={toOption(sourcePatientSite)}
                    onChange={option => setSourcePatientSite(option?.value || null)}
                    onCreateOption={name => setSourcePatientSite(name.trim())}
                    options={siteOptions}
                  />
                </Box>
              </Box>
            </Flex>
          </Flex>
        </DialogContent>
        <DialogActions>
          <Button variant="textSecondary" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button
            id="merge-workspaces-merge"
            variant="primary"
            disabled={!sourceId || !targetId}
            onClick={() => setConfirming(true)}
          >
            {t('Merge')}
          </Button>
        </DialogActions>
      </Dialog>
      <MergeWorkspacesConfirmDialog
        open={open && confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => onMerge({ sourceId, targetId, sourcePatientTag, sourcePatientSite, confirmed: true })}
        processing={merging}
        sourceName={sourceName}
        targetName={targetName}
        sourcePatientTag={sourcePatientTag}
        sourcePatientSite={sourcePatientSite}
      />
    </>
  );
};

MergeWorkspacesDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  workspaces: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
  })),
  onGenerateReport: PropTypes.func.isRequired,
  generatingReport: PropTypes.bool,
  onMerge: PropTypes.func.isRequired,
  merging: PropTypes.bool,
};

export default MergeWorkspacesDialog;
