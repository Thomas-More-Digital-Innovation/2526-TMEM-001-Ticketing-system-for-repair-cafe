'use client';

import { useState } from 'react';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Table from '../../components/Table';
import ConfirmModal from '../../components/ConfirmModal';
import VoorwerpEditModal from '../../components/modals/VoorwerpEditModal';
import VoorwerpDetailsModal from '../../components/modals/VoorwerpDetailsModal';
import { printVoorwerpTicket, updateVoorwerp } from '@/lib/actions/voorwerpen';
import type { getVoorwerpen } from '@/lib/data/voorwerpen';
import { formatDate, formatRepairStatus, formatTime, voorwerpenToCsv, type VoorwerpDetails } from '@/lib/voorwerpenExport';
import { Eye, Printer } from '@deemlol/next-icons';

interface VoorwerpenClientProps {
    readonly voorwerpen: Awaited<ReturnType<typeof getVoorwerpen>>;
    readonly afdelingen: { afdelingId: number; naam: string }[];
    readonly statuses: { voorwerpStatusId: number; naam: string }[];
}

interface TableRow extends VoorwerpDetails {
    departmentId: number;
    statusId: number;
}

export default function VoorwerpenClient({ voorwerpen, afdelingen, statuses }: VoorwerpenClientProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState<TableRow | null>(null);
    const [detailsItem, setDetailsItem] = useState<TableRow | null>(null);
    const [modalTitle, setModalTitle] = useState('Voorwerp bewerken');
    const [printingVolgnummer, setPrintingVolgnummer] = useState<string | null>(null);
    const [showPrintFeedbackModal, setShowPrintFeedbackModal] = useState(false);
    const [printFeedbackTitle, setPrintFeedbackTitle] = useState('');
    const [printFeedbackDescription, setPrintFeedbackDescription] = useState('');

    const columns = [
        { key: 'registrationDate', header: 'Aanmeldingsdatum' },
        { key: 'registrationTime', header: 'Aanmeldingsuur' },
        { key: 'customerName', header: 'Klant' },
        { key: 'customerPhone', header: 'Telefoonnummer' },
        { key: 'department', header: 'Afdeling' },
        { key: 'description', header: 'Beschrijving' },
        { key: 'problem', header: 'Probleem/Klacht' },
        { key: 'volgnummer', header: 'Volgnummer' },
        { key: 'status', header: 'Status' }
    ];

    const renderCell = (key: string, value: any) => {
        if ((key === 'description' || key === 'problem' || key === 'customerPhone') && (!value || String(value).trim() === '')) {
            return '-';
        }
        return value;
    };

    // Transform data for table
    const tableData: TableRow[] = voorwerpen.map((voorwerp) => ({
        volgnummer: voorwerp.volgnummer,
        registrationDate: formatDate(voorwerp.aanmeldingsDatum),
        registrationTime: formatTime(voorwerp.aanmeldingsTijd),
        cafedag: voorwerp.cafedagVoorwerp
            .map(({ cafedag }) => `${cafedag.cafe.naam} (${formatDate(cafedag.startDatum)})`)
            .join(', '),
        customerName: voorwerp.klant.klantnaam,
        customerPhone: voorwerp.klant.telNummer || '',
        customerType: voorwerp.klant.klantType.naam,
        department: voorwerp.afdeling.naam,
        description: voorwerp.voorwerpBeschrijving || '',
        problem: voorwerp.klachtBeschrijving || '',
        advice: voorwerp.advies || '',
        status: voorwerp.voorwerpStatus.naam,
        repairStatus: formatRepairStatus(voorwerp.reparatieStatus?.status),
        materials: voorwerp.gebruikteMaterialen
            .map(({ aantal, materiaal }) => `${aantal}x ${materiaal.naam}`)
            .join(', '),
        deliveredAt: voorwerp.klaarDuur
            ? `${formatDate(voorwerp.klaarDuur)} ${formatTime(voorwerp.klaarDuur)}`
            : '',
        departmentId: voorwerp.afdeling.afdelingId,
        statusId: voorwerp.voorwerpStatus.voorwerpStatusId,
    }));

    const normalizedSearch = searchTerm.toLowerCase();
    const filteredData = tableData.filter((item) =>
        [item.volgnummer, item.description, item.problem, item.customerName, item.customerPhone]
            .some((value) => value.toLowerCase().includes(normalizedSearch))
    );

    const handleExport = () => {
        const blob = new Blob([voorwerpenToCsv(filteredData)], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `voorwerpen-${new Date().toLocaleDateString('sv-SE')}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    };

    const handleEdit = (item: TableRow) => {
        setSelectedItem(item);
        setModalTitle('Voorwerp bewerken');
        setShowEditModal(true);
    };

    const handleDelete = (item: TableRow) => {
        setSelectedItem(item);
        setShowDeleteModal(true);
    };

    const handlePrintTicket = async (item: TableRow) => {
        setPrintingVolgnummer(item.volgnummer);

        try {
            const result = await printVoorwerpTicket(item.volgnummer);

            if (!result.success) {
                setPrintFeedbackTitle('Printen mislukt');
                setPrintFeedbackDescription('Fout bij het printen van ticket: ' + result.error);
                setShowPrintFeedbackModal(true);
                return;
            }

            setPrintFeedbackTitle('Ticket verzonden');
            setPrintFeedbackDescription(`Ticket verzonden naar printer voor volgnummer ${item.volgnummer}`);
            setShowPrintFeedbackModal(true);
        } finally {
            setPrintingVolgnummer(null);
        }
    };

    const confirmEdit = async (data: { problem: string; description: string; advice: string; department: string; status: string }) => {
        if (selectedItem) {
            // Find afdeling and status IDs from names
            const afdeling = afdelingen.find(a => a.naam.toLowerCase() === data.department.toLowerCase());
            const status = statuses.find(s => s.naam.toLowerCase() === data.status.toLowerCase());

            const result = await updateVoorwerp(selectedItem.volgnummer, {
                voorwerpBeschrijving: data.description,
                klachtBeschrijving: data.problem,
                advies: data.advice,
                ...(afdeling && { afdelingId: afdeling.afdelingId }),
                ...(status && { voorwerpStatusId: status.voorwerpStatusId }),
            });

            if (result.success) {
                setShowEditModal(false);
                setSelectedItem(null);
            } else {
                alert('Fout bij het bijwerken: ' + result.error);
            }
        }
    };

    // const confirmDelete = async () => {
    //     if (selectedItem) {
    //         // Import delete function dynamically
    //         const { deleteVoorwerp } = await import('@/lib/actions/voorwerpen');
    //         const result = await deleteVoorwerp(selectedItem.volgnummer);
    //         if (result.success) {
    //             setShowDeleteModal(false);
    //             setSelectedItem(null);
    //         } else {
    //             alert('Fout bij het verwijderen: ' + result.error);
    //         }
    //     }
    // };

    return (
        <>
            {/* Content */}
            <div className="flex flex-col gap-2.5 px-2.5 lg:px-24">
                {/* Search */}
                <div className="flex flex-col lg:flex-row items-start lg:items-end gap-2.5">
                    <div className="flex-1 w-full">
                        <Input
                            label="Zoeken"
                            placeholder="Volgnummer, beschrijving of klant"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button
                        variant="primary"
                        className="h-10"
                        onClick={handleExport}
                        disabled={filteredData.length === 0}
                    >
                        Exporteren naar CSV
                    </Button>
                </div>

                {/* Table */}
                <div className="py-2.5 overflow-x-auto">
                        <Table
                        columns={columns}
                        data={filteredData}
                        onEdit={handleEdit}
                        renderActions={(item: TableRow) => (
                            <>
                                <button
                                    onClick={() => setDetailsItem(item)}
                                    className="cursor-pointer"
                                    title="Details bekijken"
                                    aria-label="Details bekijken"
                                >
                                    <Eye size={24} color="#000000" />
                                </button>
                                <button
                                    onClick={() => handlePrintTicket(item)}
                                    className="cursor-pointer"
                                    disabled={printingVolgnummer === item.volgnummer}
                                    title="Print ticket"
                                    aria-label="Print ticket"
                                >
                                    <Printer
                                        size={24}
                                        color={printingVolgnummer === item.volgnummer ? '#777777' : '#000000'}
                                    />
                                </button>
                            </>
                        )}
                        renderCell={renderCell}
                        />
                </div>
            </div>

            <VoorwerpDetailsModal item={detailsItem} onClose={() => setDetailsItem(null)} />

            {/* Edit Modal */}
            <VoorwerpEditModal
                isOpen={showEditModal}
                item={selectedItem ? {
                    problem: selectedItem.problem,
                    description: selectedItem.description,
                    advice: selectedItem.advice,
                    department: selectedItem.department.toLowerCase(),
                    status: selectedItem.status.toLowerCase(),
                } : null}
                afdelingen={afdelingen}
                statuses={statuses}
                onConfirm={confirmEdit}
                onCancel={() => {
                    setShowEditModal(false);
                    setSelectedItem(null);
                }}
                title={modalTitle}
            />

            {/* Delete Modal */}
            <ConfirmModal
                isOpen={showDeleteModal}
                title="Ben je zeker?"
                description="Dit is onomkeerbaar"
                onConfirm={() => {}}
                // onConfirm={confirmDelete}
                onCancel={() => setShowDeleteModal(false)}
            />

            <ConfirmModal
                isOpen={showPrintFeedbackModal}
                title={printFeedbackTitle}
                description={printFeedbackDescription}
                onConfirm={() => setShowPrintFeedbackModal(false)}
                onCancel={() => setShowPrintFeedbackModal(false)}
                confirmText="OK"
                cancelText="Sluiten"
            />
        </>
    );
}
