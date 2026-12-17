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

describe('openlmis.orders.podManage.podView state', function() {

    beforeEach(function() {
        module('proof-of-delivery-manage');
        module('proof-of-delivery-view', function($provide) {
            $provide.value('featureFlagService', {
                set: function() {},
                get: function() {}
            });
        });

        inject(function($injector) {
            this.$q = $injector.get('$q');
            this.$state = $injector.get('$state');
            this.$rootScope = $injector.get('$rootScope');
            this.authorizationService = $injector.get('authorizationService');
            this.permissionService = $injector.get('permissionService');
            this.orderTypeFactory = $injector.get('orderTypeFactory');
        });

        this.state = this.$state.get('openlmis.orders.podManage.podView');

        spyOn(this.authorizationService, 'getUser').andReturn({
            //eslint-disable-next-line camelcase
            user_id: 'user-id'
        });
        spyOn(this.permissionService, 'hasPermission').andReturn(this.$q.reject());
        spyOn(this.permissionService, 'hasPermissionWithAnyProgram').andReturn(this.$q.reject());

        this.proofOfDelivery = {
            isInitiated: function() {
                return true;
            }
        };

        this.orderOfType = function(type) {
            return {
                type: type,
                requestingFacility: {
                    id: 'requesting-id'
                },
                program: {
                    id: 'program-id'
                }
            };
        };

        this.canEdit = function(order) {
            var result;
            this.state.views['@openlmis'].resolve.canEdit(this.authorizationService, this.permissionService,
                order, this.proofOfDelivery, this.orderTypeFactory)
                .then(function(value) {
                    result = value;
                });
            this.$rootScope.$apply();
            return result;
        };
    });

    it('should require a proof of delivery, shipment or transfer right', function() {
        expect(this.state.accessRights).toEqual([
            'PODS_MANAGE',
            'PODS_VIEW',
            'SHIPMENTS_EDIT',
            'TRANSFERS_VIEW',
            'TRANSFERS_REQUEST',
            'TRANSFERS_SEND',
            'TRANSFERS_RECEIVE'
        ]);
    });

    describe('canEdit', function() {

        it('should let TRANSFERS_RECEIVE at the requesting facility edit a transfer proof of delivery', function() {
            this.permissionService.hasPermissionWithAnyProgram.andReturn(this.$q.resolve());

            expect(this.canEdit(this.orderOfType('TRANSFER_REQUEST'))).toBe(true);
            expect(this.permissionService.hasPermissionWithAnyProgram).toHaveBeenCalledWith('user-id', {
                right: 'TRANSFERS_RECEIVE',
                facilityId: 'requesting-id'
            });
        });

        it('should not let PODS_MANAGE edit a transfer proof of delivery', function() {
            this.permissionService.hasPermission.andReturn(this.$q.resolve());

            expect(this.canEdit(this.orderOfType('TRANSFER_PUSH'))).toBe(false);
        });

        it('should let PODS_MANAGE for the program edit a requisition proof of delivery', function() {
            this.permissionService.hasPermission.andReturn(this.$q.resolve());

            expect(this.canEdit(this.orderOfType('REQUISITION'))).toBe(true);
            expect(this.permissionService.hasPermission).toHaveBeenCalledWith('user-id', {
                right: 'PODS_MANAGE',
                facilityId: 'requesting-id',
                programId: 'program-id'
            });
        });

        it('should not let TRANSFERS_RECEIVE edit a requisition proof of delivery', function() {
            this.permissionService.hasPermissionWithAnyProgram.andReturn(this.$q.resolve());

            expect(this.canEdit(this.orderOfType('REQUISITION_LESS'))).toBe(false);
        });

        it('should check PODS_MANAGE when the order has no type', function() {
            this.permissionService.hasPermission.andReturn(this.$q.resolve());

            expect(this.canEdit(this.orderOfType(undefined))).toBe(true);
        });

        it('should not edit a confirmed proof of delivery', function() {
            this.permissionService.hasPermissionWithAnyProgram.andReturn(this.$q.resolve());
            this.proofOfDelivery.isInitiated = function() {
                return false;
            };

            expect(this.canEdit(this.orderOfType('TRANSFER_REQUEST'))).toBe(false);
        });
    });

});
