sap.ui.define([
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/odata/v2/ODataModel"
], function (MessageToast, MessageBox, ODataModel) {
    "use strict";

    return {
        Preview: function (oEvent) {
            const oView = this.getView();
            // Adjusting parent navigation to reach the table depending on your UI structure
            const oTable = oEvent.getSource().getParent().getParent();
            const aSelectedItems = oTable.getSelectedItems();

            if (!aSelectedItems.length) {
                MessageToast.show("Please select at least one record");
                return;
            }

            oView.setBusy(true);
            const oModel = new ODataModel("/sap/opu/odata/sap/ZSB_JOURNAL_V", true);
            let iCompleted = 0;

            aSelectedItems.forEach((oItem) => {
                const aCells = oItem.getCells();
                
                // Extracting values based on the positions defined in your CDS
                const sAccountingDocument = aCells[0].getText();
                const sCompanyCode = aCells[1].getText();
                const sFiscalYear = aCells[2].getText();

                // Correct OData V2 syntax for multiple keys: Entity(Key1='Val1',Key2='Val2')
                const sPath = `/ZC_JOURNAL_V(AccountingDocument='${sAccountingDocument}',CompanyCode='${sCompanyCode}',FiscalYear='${sFiscalYear}')`;

                oModel.read(sPath, {
                    success: (oData) => {
                        if (oData.base64) {
                            this.printPreview(oData.base64);
                        } else {
                            MessageBox.warning("No PDF data found for document: " + sAccountingDocument);
                        }
                        
                        iCompleted++;
                        if (iCompleted === aSelectedItems.length) {
                            oView.setBusy(false);
                        }
                    },
                    error: (oError) => {
                        iCompleted++;
                        if (iCompleted === aSelectedItems.length) {
                            oView.setBusy(false);
                        }
                        MessageBox.error("Error fetching PDF for document: " + sAccountingDocument);
                    }
                });
            });
        },

        printPreview: function (sBase64) {
            const oBlob = this.pdfBlobConversion(sBase64, "application/pdf");
            const sUrl = URL.createObjectURL(oBlob);
            const oWindow = window.open(sUrl);

            if (!oWindow) {
                MessageBox.error("Popup blocked. Please allow popups.");
                return;
            }

            // Some browsers require a slight delay or specific event to trigger print on a blob URL
            oWindow.onload = function () {
                oWindow.print();
            };
        },

        pdfBlobConversion: function (b64Data, contentType) {
            contentType = contentType || "application/pdf";
            b64Data = b64Data.replace(/^[^,]+,/, "").replace(/\s/g, "");
            const byteCharacters = atob(b64Data);
            const byteArrays = [];

            for (let offset = 0; offset < byteCharacters.length; offset += 512) {
                const slice = byteCharacters.slice(offset, offset + 512);
                const byteNumbers = new Array(slice.length);
                for (let i = 0; i < slice.length; i++) {
                    byteNumbers[i] = slice.charCodeAt(i);
                }
                byteArrays.push(new Uint8Array(byteNumbers));
            }
            return new Blob(byteArrays, { type: contentType });
        }
    };
});