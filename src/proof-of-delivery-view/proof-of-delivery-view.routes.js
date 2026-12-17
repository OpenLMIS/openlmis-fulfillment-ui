/*
 * This program is part of the OpenLMIS logistics management information system platform software.
 * Copyright © 2017 VillageReach
 *
 * This program is free software: you can redistribute it and/or modify it under the terms
 * of the GNU Affero General Public License as published by the Free Software Foundation, either
 * version 3 of the License, or (at your option) any later version.
 *  
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
 * without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. 
 * See the GNU Affero General Public License for more details. You should have received a copy of
 * the GNU Affero General Public License along with this program. If not, see
 * http://www.gnu.org/licenses.  For additional information contact info@OpenLMIS.org. 
 */

(function() {

    'use strict';

    angular
        .module('proof-of-delivery-view')
        .config(routes);

    routes.$inject = ['$stateProvider', 'FULFILLMENT_RIGHTS', 'ORDER_TYPE'];

    function routes($stateProvider, FULFILLMENT_RIGHTS, ORDER_TYPE) {

        $stateProvider.state('openlmis.orders.podManage.podView', {
            label: 'proofOfDeliveryView.viewProofOfDelivery',
            url: '^/pod/:podId?page&size',
            accessRights: [
                FULFILLMENT_RIGHTS.PODS_MANAGE,
                FULFILLMENT_RIGHTS.PODS_VIEW,
                FULFILLMENT_RIGHTS.SHIPMENTS_EDIT,
                FULFILLMENT_RIGHTS.TRANSFERS_VIEW,
                FULFILLMENT_RIGHTS.TRANSFERS_REQUEST,
                FULFILLMENT_RIGHTS.TRANSFERS_SEND,
                FULFILLMENT_RIGHTS.TRANSFERS_RECEIVE
            ],
            views: {
                '@openlmis': {
                    templateUrl: 'proof-of-delivery-view/proof-of-delivery-view.html',
                    controller: 'ProofOfDeliveryViewController',
                    controllerAs: 'vm',
                    resolve: {
                        proofOfDelivery: function($stateParams, proofOfDeliveryService) {
                            return proofOfDeliveryService.get($stateParams.podId);
                        },
                        order: function(proofOfDelivery) {
                            return proofOfDelivery.shipment.order;
                        },
                        reasons: function(stockReasonsFactory, order) {
                            return stockReasonsFactory.getReasons(order.program.id, order.facility.type.id, 'DEBIT');
                        },
                        orderLineItems: function(proofOfDelivery, order, fulfillingLineItemFactory) {
                            return fulfillingLineItemFactory
                                .groupByOrderable(proofOfDelivery.lineItems, order.orderLineItems);
                        },
                        canEdit: function(authorizationService, permissionService, order, proofOfDelivery) {
                            var user = authorizationService.getUser();
                            // transfer rights are given per facility, without a program
                            return (isTransfer(order, ORDER_TYPE)
                                ? permissionService.hasPermissionWithAnyProgram(user.user_id, {
                                    right: FULFILLMENT_RIGHTS.TRANSFERS_RECEIVE,
                                    facilityId: order.requestingFacility.id
                                })
                                : permissionService.hasPermission(user.user_id, {
                                    right: FULFILLMENT_RIGHTS.PODS_MANAGE,
                                    facilityId: order.requestingFacility.id,
                                    programId: order.program.id
                                }))
                                .then(function() {
                                    return proofOfDelivery.isInitiated();
                                })
                                .catch(function() {
                                    return false;
                                });
                        }
                    }
                }
            }
        });
    }

    function isTransfer(order, ORDER_TYPE) {
        return order.type === ORDER_TYPE.TRANSFER_REQUEST || order.type === ORDER_TYPE.TRANSFER_PUSH;
    }

})();
